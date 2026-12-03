using Bookstore.Data;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Api.Services.Common;

internal class ReviewOperationsService(AppDbContext ctx)
{
    public async Task ExecuteDeleteAndRecalculateAsync(
        Review review,
        CancellationToken ct = default
    )
    {
        var bookId = review.BookId;
        var strategy = ctx.Database.CreateExecutionStrategy();

        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await ctx.Database.BeginTransactionAsync(ct);

            if (ctx.Entry(review).State == EntityState.Detached)
                ctx.Reviews.Attach(review);

            ctx.Reviews.Remove(review);
            await ctx.SaveChangesAsync(ct);

            await RecalculateBookRatingAsync(bookId, ct);

            await transaction.CommitAsync(ct);
        });
    }

    public async Task RecalculateBookRatingAsync(int bookId, CancellationToken ct = default)
    {
        await ctx
            .Books.Where(b => b.Id == bookId)
            .ExecuteUpdateAsync(
                setters =>
                    setters
                        .SetProperty(
                            b => b.TotalReviews,
                            b => ctx.Reviews.Count(r => r.BookId == bookId && !r.IsDeleted)
                        )
                        .SetProperty(
                            b => b.AverageRating,
                            b =>
                                (double)
                                    Math.Round(
                                        ctx.Reviews.Where(r => r.BookId == bookId && !r.IsDeleted)
                                            .Select(r => (decimal?)r.Rating)
                                            .Average()
                                            ?? 0m,
                                        1
                                    )
                        ),
                ct
            );
    }
}
