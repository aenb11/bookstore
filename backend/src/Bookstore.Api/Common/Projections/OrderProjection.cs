using System.Linq.Expressions;
using Bookstore.Api.DTOs.Orders;
using Bookstore.Data.Entities;

namespace Bookstore.Api.Common.Projections;

public static class OrderProjection
{
    public static readonly Expression<Func<Order, OrderSummaryResponseDto>> ToSummaryResponseDto =
        o => new OrderSummaryResponseDto
        {
            Id = o.Id,
            ShippingFee = o.ShippingFee,
            TotalAmount = o.Items.Sum(i => i.SalePrice * i.Quantity) + o.ShippingFee,
            TotalItems = o.Items.Sum(i => i.Quantity),

            FirstBookTitle = o.Items.Select(i => i.Book.Title).FirstOrDefault() ?? string.Empty,
            FirstBookImageUrl =
                o.Items.Select(i =>
                        i.Book.Images.OrderBy(img => img.SortOrder)
                            .Select(img => img.ImageKey)
                            .FirstOrDefault()
                    )
                    .FirstOrDefault()
                ?? "",

            Status = o.Status,
            PaymentMethod = o.PaymentMethod,
            PaymentStatus = o.PaymentStatus,
            CreatedAt = o.CreatedAt,
            UpdatedAt = o.UpdatedAt,
        };

    public static readonly Expression<
        Func<Order, OrderDetailSummaryResponseDto>
    > ToAdminSummaryDto = o => new OrderDetailSummaryResponseDto
    {
        Id = o.Id,
        AccountId = o.AccountId,
        CustomerEmail = o.Account.Email,

        RecipientName = o.RecipientName,
        RecipientPhone = o.RecipientPhone,
        City = o.City,

        ShippingFee = o.ShippingFee,
        TotalAmount = o.Items.Sum(i => i.SalePrice * i.Quantity) + o.ShippingFee,
        TotalItems = o.Items.Sum(i => i.Quantity),

        Status = o.Status,
        PaymentMethod = o.PaymentMethod,
        PaymentStatus = o.PaymentStatus,
        CreatedAt = o.CreatedAt,
        UpdatedAt = o.UpdatedAt,
    };

    public static readonly Expression<
        Func<Order, OrderDetailSummaryResponseDto>
    > ToDetailSummaryDto = o => new OrderDetailSummaryResponseDto
    {
        Id = o.Id,
        AccountId = o.AccountId,
        CustomerEmail = o.Account.Email,

        RecipientName = o.RecipientName,
        RecipientPhone = o.RecipientPhone,
        City = o.City,

        ShippingFee = o.ShippingFee,
        TotalAmount = o.Items.Sum(i => i.SalePrice * i.Quantity) + o.ShippingFee,
        TotalItems = o.Items.Sum(i => i.Quantity),

        Status = o.Status,
        PaymentMethod = o.PaymentMethod,
        PaymentStatus = o.PaymentStatus,
        CreatedAt = o.CreatedAt,
        UpdatedAt = o.UpdatedAt,
    };

    public static readonly Expression<Func<Order, OrderResponseDto>> ToResponseDto =
        o => new OrderResponseDto
        {
            Id = o.Id,
            RecipientName = o.RecipientName,
            RecipientPhone = o.RecipientPhone,
            Street = o.Street,
            Ward = o.Ward,
            District = o.District,
            City = o.City,

            Subtotal = o.Items.Sum(i => i.SalePrice * i.Quantity),
            TotalDiscount = o.Items.Sum(i => (i.ListPrice - i.SalePrice) * i.Quantity),
            ShippingFee = o.ShippingFee,
            TotalAmount = o.Items.Sum(i => i.SalePrice * i.Quantity) + o.ShippingFee,

            Status = o.Status,
            PaymentMethod = o.PaymentMethod,
            PaymentStatus = o.PaymentStatus,
            CreatedAt = o.CreatedAt,
            UpdatedAt = o.UpdatedAt,

            Items = o
                .Items.Select(i => new OrderResponseDto.OrderItemDto(
                    i.BookId,
                    i.Book.Title,
                    i.Book.Images.OrderBy(img => img.SortOrder)
                        .Select(img => img.ImageKey)
                        .FirstOrDefault()
                        ?? "",
                    i.Quantity,
                    i.ListPrice,
                    i.SalePrice
                ))
                .ToList(),
        };

    public static readonly Expression<Func<Order, OrderDetailResponseDto>> ToDetailResponseDto =
        o => new OrderDetailResponseDto
        {
            Id = o.Id,
            AccountId = o.AccountId,
            CustomerEmail = o.Account.Email,
            RecipientName = o.RecipientName,
            RecipientPhone = o.RecipientPhone,
            Street = o.Street,
            Ward = o.Ward,
            District = o.District,
            City = o.City,

            Subtotal = o.Items.Sum(i => i.SalePrice * i.Quantity),
            TotalDiscount = o.Items.Sum(i => (i.ListPrice - i.SalePrice) * i.Quantity),
            ShippingFee = o.ShippingFee,
            TotalAmount = o.Items.Sum(i => i.SalePrice * i.Quantity) + o.ShippingFee,

            Status = o.Status,
            PaymentMethod = o.PaymentMethod,
            PaymentStatus = o.PaymentStatus,
            CreatedAt = o.CreatedAt,
            UpdatedAt = o.UpdatedAt,

            Items = o
                .Items.Select(i => new OrderDetailResponseDto.OrderItemDto(
                    i.BookId,
                    i.Book.Title,
                    i.Book.Images.OrderBy(img => img.SortOrder)
                        .Select(img => img.ImageKey)
                        .FirstOrDefault()
                        ?? "",
                    i.Quantity,
                    i.ListPrice,
                    i.SalePrice
                ))
                .ToList(),
        };
}
