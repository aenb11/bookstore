using System.ComponentModel.DataAnnotations;
using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderPostDto
{
    [Required(ErrorMessage = "Recipient name is required.")]
    [StringLength(100, ErrorMessage = "Recipient name cannot exceed 100 characters.")]
    public string RecipientName { get; set; } = null!;

    [Required(ErrorMessage = "Recipient phone is required.")]
    [RegularExpression(
        @"^\d{10}$",
        ErrorMessage = "Recipient phone must be a valid 10-digit number."
    )]
    public string RecipientPhone { get; set; } = null!;

    [Required(ErrorMessage = "Street is required.")]
    [StringLength(200, ErrorMessage = "Street cannot exceed 200 characters.")]
    public string Street { get; set; } = null!;

    [Required(ErrorMessage = "Ward is required.")]
    [StringLength(100, ErrorMessage = "Ward cannot exceed 100 characters.")]
    public string Ward { get; set; } = null!;

    [Required(ErrorMessage = "District is required.")]
    [StringLength(100, ErrorMessage = "District cannot exceed 100 characters.")]
    public string District { get; set; } = null!;

    [Required(ErrorMessage = "City is required.")]
    [StringLength(100, ErrorMessage = "City cannot exceed 100 characters.")]
    public string City { get; set; } = null!;

    [Required(ErrorMessage = "Payment method is required.")]
    [EnumDataType(typeof(PaymentMethod), ErrorMessage = "Invalid payment method.")]
    public PaymentMethod PaymentMethod { get; set; }

    [MinLength(1, ErrorMessage = "Order must contain at least one item.")]
    public List<OrderItemPostDto> Items { get; set; } = [];

    public bool FromCart { get; set; } = true;

    public class OrderItemPostDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "Book ID must be a positive integer.")]
        public int BookId { get; set; }

        [Range(1, 100, ErrorMessage = "Quantity must be between 1 and 100.")]
        public int Quantity { get; set; }
    }
}
