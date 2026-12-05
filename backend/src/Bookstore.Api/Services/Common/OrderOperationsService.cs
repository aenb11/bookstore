using Bookstore.Api.Common;
using Bookstore.Data;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Services.Common;

public class OrderOperationsService(AppDbContext ctx)
{
    public void ValidateStatusTransition(OrderStatus current, OrderStatus next)
    {
        var isValid = (current, next) switch
        {
            (OrderStatus.Pending, OrderStatus.Confirmed) => true,
            (OrderStatus.Pending, OrderStatus.Cancelled) => true,
            (OrderStatus.Confirmed, OrderStatus.Shipping) => true,
            (OrderStatus.Confirmed, OrderStatus.Cancelled) => true,
            (OrderStatus.Shipping, OrderStatus.Delivered) => true,
            _ => false,
        };

        if (!isValid)
            throw new BadRequestException(
                $"Cannot transition order status from {current} to {next}."
            );
    }

    public async Task CancelOrderAsync(Order order, CancellationToken ct = default)
    {
        ValidateStatusTransition(order.Status, OrderStatus.Cancelled);

        order.Status = OrderStatus.Cancelled;

        if (order.PaymentStatus == PaymentStatus.Paid)
            order.PaymentStatus = PaymentStatus.Refunded;

        var bookIds = order.Items.Select(i => i.BookId).Distinct().ToList();
        var books = await ctx
            .Books.Where(b => bookIds.Contains(b.Id))
            .ToDictionaryAsync(b => b.Id, ct);

        foreach (var item in order.Items)
        {
            if (books.TryGetValue(item.BookId, out var book))
            {
                book.StockQuantity += item.Quantity;
            }
        }

        await ctx.SaveChangesAsync(ct);
    }

    public static int CalculateShippingFee(int salePrice) => salePrice > 300000 ? 0 : 30000;
}
