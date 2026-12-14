namespace Bookstore.Api.DTOs.Orders;

public class OrderCreateResponseDto
{
    public int Id { get; set; }
    public string PaymentSignature { get; set; } = null!;
}
