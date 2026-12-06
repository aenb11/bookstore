using Bookstore.Api.Common.Enums;
using Bookstore.Api.Common.Extensions;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Queries;

public static class OrderQueryExtension
{
    public static IQueryable<Order> ApplyBaseFilter<TSortBy>(
        this IQueryable<Order> q,
        OrderFilterParamBase<TSortBy> f
    )
        where TSortBy : struct, Enum
    {
        return q.WhereIf(f.Id.HasValue, t => t.Id == f.Id)
            .WhereIf(f.Status.HasValue, t => t.Status == f.Status)
            .WhereIf(f.PaymentMethod.HasValue, t => t.PaymentMethod == f.PaymentMethod)
            .WhereIf(f.PaymentStatus.HasValue, t => t.PaymentStatus == f.PaymentStatus)
            .WhereIf(f.CreatedFrom.HasValue, t => t.CreatedAt >= f.CreatedFrom)
            .WhereIf(f.CreatedTo.HasValue, t => t.CreatedAt <= f.CreatedTo)
            .WhereIf(f.UpdatedFrom.HasValue, t => t.UpdatedAt >= f.UpdatedFrom)
            .WhereIf(f.UpdatedTo.HasValue, t => t.UpdatedAt <= f.UpdatedTo);
    }

    public static IQueryable<Order> ApplyManagementFilter(
        this IQueryable<Order> q,
        OrderManagementFilterParam f
    )
    {
        var keyword = f.Keyword?.Trim();
        string? pattern = null;

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var escapedKeyword = keyword
                .Replace(@"\", @"\\")
                .Replace("%", @"\%")
                .Replace("_", @"\_");
            pattern = $"%{escapedKeyword}%";
        }

        return q.ApplyBaseFilter(f)
            .WhereIf(f.AccountId.HasValue, t => t.AccountId == f.AccountId)
            .WhereIf(
                pattern is not null,
                t =>
                    EF.Functions.ILike(t.Account.Email, pattern!)
                    || EF.Functions.ILike(t.RecipientName, pattern!)
                    || EF.Functions.ILike(t.RecipientPhone, pattern!)
                    || EF.Functions.ILike(t.City, pattern!)
            );
    }

    public static IQueryable<Order> ApplyBaseSort(this IQueryable<Order> q, OrderFilterParam f)
    {
        var isDescending = f.SortOrder == SortOrder.Descending;

        var ordered = f.SortBy switch
        {
            OrderSortBy.CreatedAt => isDescending
                ? q.OrderByDescending(t => t.CreatedAt)
                : q.OrderBy(t => t.CreatedAt),
            OrderSortBy.UpdatedAt => isDescending
                ? q.OrderByDescending(t => t.UpdatedAt)
                : q.OrderBy(t => t.UpdatedAt),
            OrderSortBy.TotalAmount => isDescending
                ? q.OrderByDescending(t =>
                    t.Items.Sum(i => i.Quantity * i.SalePrice) + t.ShippingFee
                )
                : q.OrderBy(t => t.Items.Sum(i => i.Quantity * i.SalePrice) + t.ShippingFee),
            OrderSortBy.TotalItems => isDescending
                ? q.OrderByDescending(t => t.Items.Sum(i => i.Quantity))
                : q.OrderBy(t => t.Items.Sum(i => i.Quantity)),
            _ => throw new ArgumentOutOfRangeException($"Invalid sort by value: {f.SortBy}"),
        };

        return ordered.ThenByDescending(t => t.Id);
    }

    public static IQueryable<Order> ApplyManagementSort(
        this IQueryable<Order> q,
        OrderManagementFilterParam f
    )
    {
        var isDescending = f.SortOrder == SortOrder.Descending;

        var ordered = f.SortBy switch
        {
            OrderManagementSortBy.CreatedAt => isDescending
                ? q.OrderByDescending(t => t.CreatedAt)
                : q.OrderBy(t => t.CreatedAt),
            OrderManagementSortBy.UpdatedAt => isDescending
                ? q.OrderByDescending(t => t.UpdatedAt)
                : q.OrderBy(t => t.UpdatedAt),
            OrderManagementSortBy.TotalAmount => isDescending
                ? q.OrderByDescending(t =>
                    t.Items.Sum(i => i.Quantity * i.SalePrice) + t.ShippingFee
                )
                : q.OrderBy(t => t.Items.Sum(i => i.Quantity * i.SalePrice) + t.ShippingFee),
            OrderManagementSortBy.TotalItems => isDescending
                ? q.OrderByDescending(t => t.Items.Sum(i => i.Quantity))
                : q.OrderBy(t => t.Items.Sum(i => i.Quantity)),
            _ => throw new ArgumentOutOfRangeException($"Invalid sort by value: {f.SortBy}"),
        };

        return ordered.ThenByDescending(t => t.Id);
    }
}
