using System.ComponentModel.DataAnnotations;
using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public class OrderStatusPatchDto
{
    [Required(ErrorMessage = "Order status is required.")]
    [EnumDataType(typeof(OrderStatus), ErrorMessage = "Invalid order status.")]
    public OrderStatus Status { get; set; }
}
