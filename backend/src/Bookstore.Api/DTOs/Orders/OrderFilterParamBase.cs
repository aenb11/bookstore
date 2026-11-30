using Bookstore.Api.Common.Enums;
using Bookstore.Api.Common.Pagination;
using Bookstore.Data.Entities;

namespace Bookstore.Api.DTOs.Orders;

public abstract class OrderFilterParamBase<TSortBy> : PaginationParam
    where TSortBy : struct, Enum
{
    public int? Id { get; set; }

    public OrderStatus? Status { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public PaymentStatus? PaymentStatus { get; set; }

    public DateTimeOffset? CreatedFrom { get; set; }
    public DateTimeOffset? CreatedTo { get; set; }

    public DateTimeOffset? UpdatedFrom { get; set; }
    public DateTimeOffset? UpdatedTo { get; set; }

    public abstract TSortBy SortBy { get; set; }
    public SortOrder SortOrder { get; set; } = SortOrder.Descending;
}
