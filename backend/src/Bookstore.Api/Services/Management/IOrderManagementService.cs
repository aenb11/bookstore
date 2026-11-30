using Bookstore.Api.Common.Pagination;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Data.Entities;

namespace Bookstore.Api.Services.Management;

public interface IOrderManagementService
{
    Task<PagedResult<OrderDetailSummaryResponseDto>> GetOrderDetailsAsync(
        OrderManagementFilterParam f,
        CancellationToken ct = default
    );

    Task<OrderDetailResponseDto?> GetOrderDetailByIdAsync(
        int orderId,
        CancellationToken ct = default
    );

    Task UpdateOrderStatusAsync(
        int orderId,
        OrderStatus nextStatus,
        CancellationToken ct = default
    );

    Task UpdateOrderPaymentStatusAsync(
        int orderId,
        PaymentStatus nextStatus,
        CancellationToken ct = default
    );
}
