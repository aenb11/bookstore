using Bookstore.Api.Common;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Api.Services.Storefront;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Bookstore.Api.Controllers.Storefront;

[ApiController]
[Route("api/v1/orders")]
[Authorize(Roles = $"{AppRole.Customer}")]
public class OrderController(IOrderService orderService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetOrderSummariesAsync(
        [FromQuery] OrderFilterParam f,
        CancellationToken ct
    )
    {
        var accountId = User.GetAccountId();
        return Ok(await orderService.GetOrderSummariesAsync(accountId, f, ct));
    }

    [HttpGet("{orderId:int}")]
    public async Task<IActionResult> GetOrderByIdAsync(
        [FromRoute] int orderId,
        CancellationToken ct
    )
    {
        var accountId = User.GetAccountId();
        var order = await orderService.GetOrderByIdAsync(accountId, orderId, ct);
        if (order is null)
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Order not found",
                detail: $"Order with id {orderId} not found"
            );
        return Ok(order);
    }

    [HttpPatch("{orderId:int}/cancel")]
    public async Task<IActionResult> CancelOrderAsync([FromRoute] int orderId, CancellationToken ct)
    {
        var accountId = User.GetAccountId();
        await orderService.CancelOrderAsync(accountId, orderId, ct);
        return NoContent();
    }

    [HttpPost]
    public async Task<IActionResult> CreateOrder([FromBody] OrderPostDto dto, CancellationToken ct)
    {
        var accountId = User.GetAccountId();
        var result = await orderService.CreateOrderAsync(accountId, dto, ct);

        return StatusCode(StatusCodes.Status201Created, result);
    }

    // WARN: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
    [HttpPatch("mock-payment")]
    public async Task<IActionResult> UpdateOrderPaymentStatusAsync(
        [FromBody] OrderCreateResponseDto dto,
        CancellationToken ct
    )
    {
        var accountId = User.GetAccountId();
        await orderService.UpdateOrderPaymentStatusAsync(accountId, dto, ct);
        return NoContent();
    }
}
