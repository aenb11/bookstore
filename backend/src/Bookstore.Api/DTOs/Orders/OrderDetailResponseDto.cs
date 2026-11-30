using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderDetailResponseDto
{
    public int Id { get; set; }

    public int AccountId { get; set; }
    public string CustomerEmail { get; set; } = null!;

    public string RecipientName { get; set; } = null!;
    public string RecipientPhone { get; set; } = null!;
    public string Street { get; set; } = null!;
    public string Ward { get; set; } = null!;
    public string District { get; set; } = null!;
    public string City { get; set; } = null!;

    public int Subtotal { get; set; }
    public int TotalDiscount { get; set; }
    public int ShippingFee { get; set; }
    public int TotalAmount { get; set; }

    public OrderStatus Status { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }

    public List<OrderItemDto> Items { get; set; } = [];

    public record OrderItemDto(
        int BookId,
        string BookTitle,
        string BookImageUrl,
        int Quantity,
        int ListPrice,
        int SalePrice
    );
}
