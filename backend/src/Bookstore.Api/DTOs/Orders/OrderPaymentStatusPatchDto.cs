using System.ComponentModel.DataAnnotations;
using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderPaymentStatusPatchDto
{
    [Required(ErrorMessage = "Payment status is required.")]
    [EnumDataType(typeof(PaymentStatus), ErrorMessage = "Invalid payment status.")]
    public PaymentStatus PaymentStatus { get; set; }
}
