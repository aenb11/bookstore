using Bookstore.Api.Common;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Api.Services.Management;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookstore.Api.Controllers.Management;

[ApiController]
[Route("api/v1/management/orders")]
[Authorize(Roles = $"{AppRole.Admin},{AppRole.Staff}")]
[Tags("Management - Orders")]
public class OrderController(IOrderManagementService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetOrderDetailsAsync(
        [FromQuery] OrderManagementFilterParam f,
        CancellationToken ct
    )
    {
        return Ok(await service.GetOrderDetailsAsync(f, ct));
    }

    [HttpGet("{orderId:int}")]
    public async Task<IActionResult> GetOrderDetailByIdAsync(
        [FromRoute] int orderId,
        CancellationToken ct
    )
    {
        var order = await service.GetOrderDetailByIdAsync(orderId, ct);
        if (order is null)
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Order not found",
                detail: $"Order with id {orderId} not found"
            );
        return Ok(order);
    }

    [HttpPatch("{orderId:int}/status")]
    public async Task<IActionResult> UpdateOrderStatusAsync(
        [FromRoute] int orderId,
        [FromBody] OrderStatusPatchDto dto,
        CancellationToken ct
    )
    {
        await service.UpdateOrderStatusAsync(orderId, dto.Status, ct);
        return NoContent();
    }

    [HttpPatch("{orderId:int}/payment-status")]
    public async Task<IActionResult> UpdateOrderPaymentStatusAsync(
        [FromRoute] int orderId,
        [FromBody] OrderPaymentStatusPatchDto dto,
        CancellationToken ct
    )
    {
        await service.UpdateOrderPaymentStatusAsync(orderId, dto.PaymentStatus, ct);
        return NoContent();
    }
}
