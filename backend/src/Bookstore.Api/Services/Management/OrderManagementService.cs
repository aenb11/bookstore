using Bookstore.Api.Common;
using Bookstore.Api.Common.Pagination;
using Bookstore.Api.Common.Projections;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Api.Extensions;
using Bookstore.Api.Queries;
using Bookstore.Api.Services.Common;
using Bookstore.Api.Services.Storage;
using Bookstore.Data;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Services.Management;

internal class OrderManagementService(
    AppDbContext ctx,
    IStorageService storageService,
    OrderOperationsService orderOperationsService
) : IOrderManagementService
{
    public async Task<OrderDetailResponseDto?> GetOrderDetailByIdAsync(
        int orderId,
        CancellationToken ct = default
    )
    {
        var result = await ctx
            .Orders.AsNoTracking()
            .Where(o => o.Id == orderId)
            .Select(OrderProjection.ToDetailResponseDto)
            .FirstOrDefaultAsync(ct);

        if (result is not null)
        {
            for (var i = 0; i < result.Items.Count; i++)
            {
                var item = result.Items[i];
                if (!string.IsNullOrEmpty(item.BookImageUrl))
                {
                    result.Items[i] = item with
                    {
                        BookImageUrl = storageService.GetUrl(item.BookImageUrl),
                    };
                }
            }
        }

        return result;
    }

    public async Task<PagedResult<OrderDetailSummaryResponseDto>> GetOrderDetailsAsync(
        OrderManagementFilterParam f,
        CancellationToken ct = default
    )
    {
        return await ctx
            .Orders.AsNoTracking()
            .ApplyManagementFilter(f)
            .ApplyManagementSort(f)
            .Select(OrderProjection.ToDetailSummaryDto)
            .ToPagedResultAsync(f.PageNumber, f.PageSize, ct);
    }

    public async Task UpdateOrderPaymentStatusAsync(
        int orderId,
        PaymentStatus nextStatus,
        CancellationToken ct = default
    )
    {
        var order =
            await ctx.Orders.FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException($"Order with ID {orderId} was not found.");

        if (order.PaymentStatus == nextStatus)
            return;

        var isValidPaymentTransition = (order.PaymentStatus, nextStatus) switch
        {
            (PaymentStatus.Pending, PaymentStatus.Paid) => true,
            (PaymentStatus.Pending, PaymentStatus.Failed) => true,
            (PaymentStatus.Paid, PaymentStatus.Refunded) => true,
            _ => false,
        };

        if (!isValidPaymentTransition)
            throw new BadRequestException(
                $"Cannot transition payment status from {order.PaymentStatus} to {nextStatus}."
            );

        if (
            nextStatus is PaymentStatus.Paid or PaymentStatus.Failed
            && order.Status == OrderStatus.Cancelled
        )
            throw new BadRequestException("Cannot mark a cancelled order as Paid or Failed.");

        if (nextStatus == PaymentStatus.Refunded && order.Status != OrderStatus.Cancelled)
            throw new BadRequestException("Only cancelled orders can be marked as Refunded.");

        order.PaymentStatus = nextStatus;

        if (
            nextStatus == PaymentStatus.Paid
            && order.PaymentMethod == PaymentMethod.CreditCard
            && order.Status == OrderStatus.Pending
        )
        {
            order.Status = OrderStatus.Confirmed;
        }

        await ctx.SaveChangesAsync(ct);
    }

    public async Task UpdateOrderStatusAsync(
        int orderId,
        OrderStatus nextStatus,
        CancellationToken ct = default
    )
    {
        var order =
            await ctx.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException($"Order with ID {orderId} was not found.");

        if (nextStatus == OrderStatus.Cancelled)
        {
            await orderOperationsService.CancelOrderAsync(order, ct);
            return;
        }

        orderOperationsService.ValidateStatusTransition(order.Status, nextStatus);

        if (
            nextStatus == OrderStatus.Confirmed
            && order.PaymentMethod == PaymentMethod.CreditCard
            && order.PaymentStatus != PaymentStatus.Paid
        )
        {
            throw new BadRequestException(
                "Cannot confirm a CreditCard order that has not been paid."
            );
        }

        order.Status = nextStatus;

        if (
            nextStatus == OrderStatus.Delivered
            && order.PaymentMethod == PaymentMethod.CashOnDelivery
        )
        {
            order.PaymentStatus = PaymentStatus.Paid;
        }

        await ctx.SaveChangesAsync(ct);
    }
}
