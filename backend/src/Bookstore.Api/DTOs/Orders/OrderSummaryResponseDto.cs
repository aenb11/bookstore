using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderSummaryResponseDto
{
    public int Id { get; set; }
    public int ShippingFee { get; set; }
    public int TotalAmount { get; set; }
    public int TotalItems { get; set; }

    public string FirstBookTitle { get; set; } = null!;
    public string FirstBookImageUrl { get; set; } = null!;

    public OrderStatus Status { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
}
