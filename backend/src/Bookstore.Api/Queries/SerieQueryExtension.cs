using Bookstore.Api.Common.Enums;
using Bookstore.Api.Common.Extensions;
using Bookstore.Api.DTOs.Series;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Queries;

public static class SerieQueryExtenstion
{
    public static IQueryable<Serie> ApplyBaseFilter(this IQueryable<Serie> q, SerieFilterParam f)
    {
        var namePattern = f.Name.ToLikePattern();
        return q.WhereIf(f.Name is not null, s => EF.Functions.ILike(s.Name, namePattern!));
    }

    public static IQueryable<Serie> ApplyManagementFilter(
        this IQueryable<Serie> q,
        SerieManagementFilterParam f
    )
    {
        return q.ApplyBaseFilter(f)
            .WhereIf(f.CreatedFrom.HasValue, t => t.CreatedAt >= f.CreatedFrom)
            .WhereIf(f.CreatedTo.HasValue, t => t.CreatedAt <= f.CreatedTo)
            .WhereIf(f.UpdatedFrom.HasValue, t => t.UpdatedAt >= f.UpdatedFrom)
            .WhereIf(f.UpdatedTo.HasValue, t => t.UpdatedAt <= f.UpdatedTo)
            .WhereIf(f.IsDeleted.HasValue, t => t.IsDeleted == f.IsDeleted);
    }

    public static IQueryable<Serie> ApplyManagementSort(
        this IQueryable<Serie> q,
        SerieManagementFilterParam f
    )
    {
        var isDescending = f.SortOrder == SortOrder.Descending;

        var ordered = f.SortBy switch
        {
            SerieManagementSortBy.Name => isDescending
                ? q.OrderByDescending(s => s.Name)
                : q.OrderBy(s => s.Name),
            SerieManagementSortBy.CreatedAt => isDescending
                ? q.OrderByDescending(s => s.CreatedAt)
                : q.OrderBy(s => s.CreatedAt),
            SerieManagementSortBy.UpdatedAt => isDescending
                ? q.OrderByDescending(s => s.UpdatedAt)
                : q.OrderBy(s => s.UpdatedAt),
            _ => throw new ArgumentOutOfRangeException($"Invalid sort by value: {f.SortBy}"),
        };

        return ordered.ThenByDescending(s => s.Id);
    }
}
