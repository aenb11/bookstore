namespace Bookstore.Api.DTOs.Orders;

public enum OrderSortBy
{
    CreatedAt,
    UpdatedAt,
    TotalAmount,
    TotalItems,
}

public class OrderFilterParam : OrderFilterParamBase<OrderSortBy>
{
    public override OrderSortBy SortBy { get; set; } = OrderSortBy.CreatedAt;
}
