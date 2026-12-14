using System.Security.Cryptography;
using System.Text;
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

namespace Bookstore.Api.Services.Storefront;

internal class OrderService(
    AppDbContext ctx,
    IStorageService storageService,
    OrderOperationsService orderOperationsService,
    IConfiguration config
) : IOrderService
{
    // WARN: Mock secret key for signature generation and verification (Local development/testing purposes only)
    private readonly string MockSecretKey =
        config["PaymentSettings:MockSecretKey"]
        ?? throw new InvalidOperationException("MockSecretKey is not configured.");

    public async Task<PagedResult<OrderSummaryResponseDto>> GetOrderSummariesAsync(
        int accountId,
        OrderFilterParam f,
        CancellationToken ct = default
    )
    {
        var result = await ctx
            .Orders.AsNoTracking()
            .Where(o => o.AccountId == accountId)
            .ApplyBaseFilter(f)
            .ApplyBaseSort(f)
            .Select(OrderProjection.ToSummaryResponseDto)
            .ToPagedResultAsync(f.PageNumber, f.PageSize, ct);

        foreach (var item in result.Items)
        {
            if (!string.IsNullOrEmpty(item.FirstBookImageUrl))
            {
                item.FirstBookImageUrl = storageService.GetUrl(item.FirstBookImageUrl);
            }
        }

        return result;
    }

    public async Task<OrderResponseDto?> GetOrderByIdAsync(
        int accountId,
        int orderId,
        CancellationToken ct = default
    )
    {
        var result = await ctx
            .Orders.AsNoTracking()
            .Where(o => o.AccountId == accountId && o.Id == orderId)
            .Select(OrderProjection.ToResponseDto)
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

    public async Task CancelOrderAsync(int accountId, int orderId, CancellationToken ct = default)
    {
        var order =
            await ctx
                .Orders.Include(o => o.Items)
                .FirstOrDefaultAsync(o => o.AccountId == accountId && o.Id == orderId, ct)
            ?? throw new NotFoundException($"Order with ID {orderId} not found.");

        if (order.Status != OrderStatus.Pending)
            throw new BadRequestException($"Cannot cancel order with status {order.Status}.");

        await orderOperationsService.CancelOrderAsync(order, ct);
    }

    public async Task<OrderCreateResponseDto> CreateOrderAsync(
        int accountId,
        OrderPostDto dto,
        CancellationToken ct = default
    )
    {
        // WARN: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
        var signature = "";
        var items = dto
            .Items.GroupBy(i => i.BookId)
            .Select(g => new { BookId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .ToList();

        var bookIds = items.Select(i => i.BookId).ToList();

        var strategy = ctx.Database.CreateExecutionStrategy();

        var orderId = await strategy.ExecuteAsync(async () =>
        {
            ctx.ChangeTracker.Clear();
            await using var transaction = await ctx.Database.BeginTransactionAsync(ct);

            var books = await ctx
                .Books.AsNoTracking()
                .Where(b => bookIds.Contains(b.Id))
                .Select(b => new
                {
                    b.Id,
                    b.Title,
                    b.Status,
                    b.StockQuantity,
                    b.ListPrice,
                    b.SalePrice,
                })
                .ToDictionaryAsync(b => b.Id, ct);

            var orderItems = new List<OrderItem>(items.Count);
            var subtotal = 0;

            foreach (var item in items)
            {
                if (!books.TryGetValue(item.BookId, out var book))
                    throw new BadRequestException($"Book with ID {item.BookId} not found.");

                if (book.Status != BookStatus.Available)
                    throw new BadRequestException(
                        $"Book '{book.Title}' is not available for purchase."
                    );

                if (book.StockQuantity < item.Quantity)
                    throw new BadRequestException(
                        $"Not enough stock for book '{book.Title}'. Requested: {item.Quantity}, Available: {book.StockQuantity}."
                    );

                var rows = await ctx
                    .Books.Where(b =>
                        b.Id == item.BookId
                        && b.Status == BookStatus.Available
                        && b.StockQuantity >= item.Quantity
                    )
                    .ExecuteUpdateAsync(
                        setters =>
                            setters.SetProperty(
                                b => b.StockQuantity,
                                b => b.StockQuantity - item.Quantity
                            ),
                        ct
                    );

                if (rows == 0)
                    throw new BadRequestException(
                        $"Failed to update stock for book '{book.Title}'."
                    );

                orderItems.Add(
                    new OrderItem
                    {
                        BookId = item.BookId,
                        Quantity = item.Quantity,
                        ListPrice = book.ListPrice,
                        SalePrice = book.SalePrice,
                    }
                );

                subtotal += book.SalePrice * item.Quantity;
            }

            var shippingFee = OrderOperationsService.CalculateShippingFee(subtotal);

            var order = new Order
            {
                AccountId = accountId,
                RecipientName = dto.RecipientName.Trim(),
                RecipientPhone = dto.RecipientPhone.Trim(),
                Street = dto.Street.Trim(),
                Ward = dto.Ward.Trim(),
                District = dto.District.Trim(),
                City = dto.City.Trim(),
                ShippingFee = shippingFee,
                Status = OrderStatus.Pending,
                PaymentMethod = dto.PaymentMethod,
                PaymentStatus = PaymentStatus.Pending,
                Items = orderItems,
            };

            ctx.Orders.Add(order);

            if (dto.FromCart)
                await ctx
                    .CartItems.Where(ci => ci.AccountId == accountId && bookIds.Contains(ci.BookId))
                    .ExecuteDeleteAsync(ct);

            await ctx.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            // WARN: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
            signature = GenerateSignature(order.Id.ToString(), subtotal + shippingFee);
            return order.Id;
        });

        // WARN: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
        return new OrderCreateResponseDto { Id = orderId, PaymentSignature = signature };
    }

    // WARN: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
    public async Task UpdateOrderPaymentStatusAsync(
        int accountId,
        OrderCreateResponseDto dto,
        CancellationToken ct = default
    )
    {
        var order =
            await GetOrderByIdAsync(accountId, dto.Id, ct)
            ?? throw new BadRequestException($"Order with ID {dto.Id} not found.");
        if (
            order.PaymentMethod == PaymentMethod.CashOnDelivery
            || order.PaymentStatus != PaymentStatus.Pending
        )
        {
            throw new BadRequestException(
                $"Cannot update payment status for order with ID {dto.Id}."
            );
        }

        if (!VerifySignature(dto.Id.ToString(), order.TotalAmount, dto.PaymentSignature))
        {
            throw new BadRequestException("Invalid payment signature.");
        }

        var orderEntity =
            await ctx.Orders.FirstOrDefaultAsync(
                o => o.Id == dto.Id && o.AccountId == accountId,
                ct
            ) ?? throw new BadRequestException($"Order with ID {dto.Id} not found.");

        orderEntity.PaymentStatus = PaymentStatus.Paid;

        await ctx.SaveChangesAsync(ct);
    }

    private string GenerateSignature(string orderId, int totalAmount)
    {
        var rawData = $"{orderId}|{totalAmount:0}";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(MockSecretKey));
        byte[] hashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(rawData));

        return Convert.ToHexString(hashBytes).ToLower();
    }

    private bool VerifySignature(string orderId, int totalAmount, string signature)
    {
        if (string.IsNullOrWhiteSpace(signature))
            return false;

        string expectedSignature = GenerateSignature(orderId, totalAmount);

        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expectedSignature),
            Encoding.UTF8.GetBytes(signature.ToLower())
        );
    }
}
