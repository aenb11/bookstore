using Bookstore.Api.Common.Pagination;
using Bookstore.Api.DTOs.Orders;

namespace Bookstore.Api.Services.Storefront;

public interface IOrderService
{
    Task<PagedResult<OrderSummaryResponseDto>> GetOrderSummariesAsync(
        int accountId,
        OrderFilterParam f,
        CancellationToken ct = default
    );

    Task<OrderResponseDto?> GetOrderByIdAsync(
        int accountId,
        int orderId,
        CancellationToken ct = default
    );

    Task CancelOrderAsync(int accountId, int orderId, CancellationToken ct = default);

    Task<OrderCreateResponseDto> CreateOrderAsync(
        int accountId,
        OrderPostDto dto,
        CancellationToken ct = default
    );

    // FIXME: Mock signature generation and verification for payment gateway (Local development/testing purposes only)
    Task UpdateOrderPaymentStatusAsync(
        int accountId,
        OrderCreateResponseDto dto,
        CancellationToken ct = default
    );
}
