namespace Bookstore.Api.DTOs.Orders;

public enum OrderManagementSortBy
{
    CreatedAt,
    UpdatedAt,
    TotalAmount,
    TotalItems,
    CustomerEmail,
    RecipientName,
}

public class OrderManagementFilterParam : OrderFilterParamBase<OrderManagementSortBy>
{
    public int? AccountId { get; set; }

    public string? Keyword { get; set; } // Search by recipient name, recipient phone, customer email and city

    public override OrderManagementSortBy SortBy { get; set; } = OrderManagementSortBy.CreatedAt;
}
