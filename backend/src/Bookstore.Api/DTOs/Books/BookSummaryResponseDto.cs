namespace Bookstore.Api.DTOs.Books;

public class BookSummaryResponseDto
{
    public int Id { get; set; }
    public string ThumbnailUrl { get; set; } = null!;
    public string Title { get; set; } = null!;
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = null!;
    public string AuthorName { get; set; } = null!;
    public string PublisherName { get; set; } = null!;
    public string? Description { get; set; }
    public int ListPrice { get; set; }
    public int SalePrice { get; set; }
    public int StockQuantity { get; set; }

    public int TotalReviews { get; set; }
    public double AverageRating { get; set; }
    public int SoldCount { get; set; }
}
