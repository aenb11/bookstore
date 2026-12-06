using Bookstore.Api.Common.Enums;
using Bookstore.Api.Common.Extensions;
using Bookstore.Api.DTOs.Categories;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Queries;

public static class CategoryQueryExtension
{
    public static IQueryable<Category> ApplyBaseFilter(
        this IQueryable<Category> q,
        CategoryFilterParam f
    )
    {
        var namePattern = f.Name.ToLikePattern();
        return q.WhereIf(f.Name is not null, c => EF.Functions.ILike(c.Name, namePattern!));
    }

    public static IQueryable<Category> ApplyManagementFilter(
        this IQueryable<Category> q,
        CategoryManagementFilterParam f
    )
    {
        return q.ApplyBaseFilter(f)
            .WhereIf(f.CreatedFrom.HasValue, c => c.CreatedAt >= f.CreatedFrom)
            .WhereIf(f.CreatedTo.HasValue, c => c.CreatedAt <= f.CreatedTo)
            .WhereIf(f.UpdatedFrom.HasValue, c => c.UpdatedAt >= f.UpdatedFrom)
            .WhereIf(f.UpdatedTo.HasValue, c => c.UpdatedAt <= f.UpdatedTo)
            .WhereIf(f.IsDeleted.HasValue, c => c.IsDeleted == f.IsDeleted);
    }

    public static IQueryable<Category> ApplyManagementSort(
        this IQueryable<Category> q,
        CategoryManagementFilterParam f
    )
    {
        var isDescending = f.SortOrder == SortOrder.Descending;
        var ordered = f.SortBy switch
        {
            CategoryManagementSortBy.Name => isDescending
                ? q.OrderByDescending(c => c.Name)
                : q.OrderBy(t => t.Name),
            CategoryManagementSortBy.CreatedAt => isDescending
                ? q.OrderByDescending(c => c.CreatedAt)
                : q.OrderBy(c => c.CreatedAt),
            CategoryManagementSortBy.UpdatedAt => isDescending
                ? q.OrderByDescending(c => c.UpdatedAt)
                : q.OrderBy(c => c.UpdatedAt),
            _ => throw new ArgumentOutOfRangeException($"Invalid sort by value: {f.SortBy}"),
        };

        return ordered.ThenByDescending(c => c.Id);
    }
}
