using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderDetailSummaryResponseDto
{
    public int Id { get; set; }

    public int AccountId { get; set; }
    public string CustomerEmail { get; set; } = null!;

    public string RecipientName { get; set; } = null!;
    public string RecipientPhone { get; set; } = null!;
    public string City { get; set; } = null!;

    public int ShippingFee { get; set; }
    public int TotalAmount { get; set; }
    public int TotalItems { get; set; }

    public OrderStatus Status { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
}
