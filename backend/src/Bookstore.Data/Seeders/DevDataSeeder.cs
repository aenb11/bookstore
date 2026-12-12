using Bogus;
using Bookstore.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bookstore.Data.Seeders;

public static class DevDataSeeder
{
    private const int sampleImageCount = 10;

    public static async Task SeedAsync(DbContext context, bool _, CancellationToken ct)
    {
        Randomizer.Seed = new Random(2026);

        if (!await context.Set<Category>().AnyAsync(ct))
        {
            context
                .Set<Category>()
                .AddRange(
                    new Category { Name = "Văn học Việt Nam" },
                    new Category { Name = "Văn học Nước ngoài" },
                    new Category { Name = "Kinh tế & Quản trị" },
                    new Category { Name = "Công nghệ thông tin" },
                    new Category { Name = "Tâm lý & Kỹ năng sống" },
                    new Category { Name = "Thiếu nhi" }
                );
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Publisher>().AnyAsync(ct))
        {
            context
                .Set<Publisher>()
                .AddRange(
                    new Publisher { Name = "NXB Trẻ" },
                    new Publisher { Name = "NXB Kim Đồng" },
                    new Publisher { Name = "NXB Nhã Nam" },
                    new Publisher { Name = "NXB Tổng Hợp TP.HCM" },
                    new Publisher { Name = "O'Reilly Media" }
                );
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Serie>().AnyAsync(ct))
        {
            context
                .Set<Serie>()
                .AddRange(
                    new Serie { Name = "Harry Potter" },
                    new Serie { Name = "Doraemon" },
                    new Serie { Name = "Robert C. Martin Series" }
                );
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Author>().AnyAsync(ct))
        {
            context
                .Set<Author>()
                .AddRange(
                    new Author { FullName = "Nguyễn Nhật Ánh", Nationality = "VN" },
                    new Author { FullName = "Haruki Murakami", Nationality = "JP" },
                    new Author { FullName = "Robert C. Martin", Nationality = "US" },
                    new Author { FullName = "Dale Carnegie", Nationality = "US" },
                    new Author { FullName = "Fujiko F. Fujio", Nationality = "JP" },
                    new Author { FullName = "Paulo Coelho", Nationality = "BR" },
                    new Author { FullName = "Martin Fowler", Nationality = "GB" }
                );
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Tag>().AnyAsync(ct))
        {
            context
                .Set<Tag>()
                .AddRange(
                    new Tag { Name = "Bestseller" },
                    new Tag { Name = "Sách mới" },
                    new Tag { Name = "Giảm giá sốc" },
                    new Tag { Name = "Kinh điển" },
                    new Tag { Name = "Lập trình" },
                    new Tag { Name = "Chữa lành" }
                );
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Account>().AnyAsync(ct))
        {
            var adminAccount = new Account
            {
                ClerkId = "user_dev_admin_000001",
                Email = "admin@bookstore.local",
                FullName = "Admin Bookstore",
                Role = AccountRole.Admin,
                Status = AccountStatus.Active,
            };

            var customerFaker = new Faker<Account>("vi")
                .RuleFor(a => a.ClerkId, f => $"user_dev_{f.Random.AlphaNumeric(16)}")
                .RuleFor(a => a.Email, f => f.Internet.Email().ToLowerInvariant())
                .RuleFor(a => a.FullName, f => f.Name.FullName())
                .RuleFor(a => a.Role, _ => AccountRole.Customer)
                .RuleFor(a => a.Status, _ => AccountStatus.Active);

            context.Set<Account>().Add(adminAccount);
            context.Set<Account>().AddRange(customerFaker.Generate(10));
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Book>().AnyAsync(ct))
        {
            var categories = await context.Set<Category>().ToListAsync(ct);
            var publishers = await context.Set<Publisher>().ToListAsync(ct);
            var series = await context.Set<Serie>().ToListAsync(ct);
            var authors = await context.Set<Author>().ToListAsync(ct);
            var tags = await context.Set<Tag>().ToListAsync(ct);

            var languages = new[] { "vi", "en" };
            var roles = Enum.GetValues<BookAuthorRole>();
            var faker = new Faker("vi");
            var books = new List<Book>();

            for (var i = 1; i <= 40; i++)
            {
                var listPrice = faker.Random.Int(8, 50) * 10_000;
                var hasDiscount = faker.Random.Bool(0.7f);
                var salePrice = hasDiscount
                    ? (int)(listPrice * faker.Random.Decimal(0.7m, 0.95m) / 1000) * 1000
                    : listPrice;

                var pickedAuthors = faker.PickRandom(authors, faker.Random.Int(1, 2)).ToList();
                var pickedTags = faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList();
                var imageCount = faker.Random.Int(1, 3);

                var book = new Book
                {
                    Isbn = faker.Random.ReplaceNumbers("978##########"),
                    Title = $"{faker.Commerce.ProductName()} (Tập {i})",
                    CategoryId = faker.PickRandom(categories).Id,
                    SerieId = faker.Random.Bool(0.3f) ? faker.PickRandom(series).Id : null,
                    PublisherId = faker.PickRandom(publishers).Id,
                    PublicationYear = faker.Random.Int(2015, 2026),
                    Language = faker.PickRandom(languages),
                    PageCount = faker.Random.Int(120, 650),
                    CoverType = faker.PickRandom<BookCover>(),
                    Weight = faker.Random.Int(200, 900),
                    AgeGroup = faker.PickRandom<BookAgeGroup>(),
                    ListPrice = listPrice,
                    SalePrice = salePrice,
                    StockQuantity = i % 10 == 0 ? 0 : faker.Random.Int(5, 100),
                    Status = i % 12 == 0 ? BookStatus.Discontinued : BookStatus.Available,
                    Description = faker.Lorem.Paragraphs(2),

                    Images =
                    [
                        .. Enumerable
                            .Range(0, imageCount)
                            .Select(idx =>
                            {
                                var fileNumber = ((i + idx - 1) % sampleImageCount) + 1;
                                return new BookImage
                                {
                                    BookId = 0,
                                    ImageKey = $"seed/book-{fileNumber}.webp",
                                    SortOrder = idx,
                                };
                            }),
                    ],

                    BookAuthors =
                    [
                        .. pickedAuthors.Select(
                            (a, idx) =>
                                new BookAuthor
                                {
                                    BookId = 0,
                                    AuthorId = a.Id,
                                    Role = idx == 0 ? roles[0] : roles[^1],
                                }
                        ),
                    ],
                };

                foreach (var tag in pickedTags)
                {
                    book.Tags.Add(tag);
                }

                books.Add(book);
            }

            context.Set<Book>().AddRange(books);
            await context.SaveChangesAsync(ct);

            var accounts = await context.Set<Account>().ToListAsync(ct);
            var reviews = new List<Review>();

            foreach (var book in books.Take(25))
            {
                var reviewers = faker.PickRandom(accounts, faker.Random.Int(2, 6)).ToList();
                var bookReviews = reviewers
                    .Select(acc => new Review
                    {
                        BookId = book.Id,
                        AccountId = acc.Id,
                        Rating = faker.Random.Int(3, 5),
                        Comment = faker.Lorem.Sentence(12),
                    })
                    .ToList();

                reviews.AddRange(bookReviews);

                book.AverageRating = Math.Round(bookReviews.Average(r => r.Rating), 2);
            }

            context.Set<Review>().AddRange(reviews);
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Address>().AnyAsync(ct))
        {
            var customerAccounts = await context
                .Set<Account>()
                .Where(a => a.Role == AccountRole.Customer)
                .ToListAsync(ct);

            var faker = new Faker("vi");
            var streets = new[]
            {
                "123 Nguyễn Văn Cừ",
                "45 Lê Lợi",
                "88 Võ Văn Ngân",
                "210 Lý Thường Kiệt",
                "19 Điện Biên Phủ",
            };
            var wards = new[]
            {
                "Phường Linh Trung",
                "Phường Bến Nghé",
                "Phường 14",
                "Phường Đa Kao",
                "Phường Tân Định",
            };
            var districts = new[]
            {
                "TP. Thủ Đức",
                "Quận 1",
                "Quận 10",
                "Quận Bình Thạnh",
                "Quận 3",
            };

            var addresses = new List<Address>();

            foreach (var acc in customerAccounts)
            {
                addresses.Add(
                    new Address
                    {
                        AccountId = acc.Id,
                        RecipientName = acc.FullName,
                        RecipientPhone = faker.Random.ReplaceNumbers("09########"),
                        Street = faker.PickRandom(streets),
                        Ward = faker.PickRandom(wards),
                        District = faker.PickRandom(districts),
                        City = "TP. Hồ Chí Minh",
                        IsDefault = true,
                    }
                );
            }

            context.Set<Address>().AddRange(addresses);
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<CartItem>().AnyAsync(ct))
        {
            var customerAccounts = await context
                .Set<Account>()
                .Where(a => a.Role == AccountRole.Customer)
                .ToListAsync(ct);

            var availableBooks = await context
                .Set<Book>()
                .Where(b => b.Status == BookStatus.Available && b.StockQuantity > 0)
                .ToListAsync(ct);

            var faker = new Faker("vi");
            var cartItems = new List<CartItem>();

            foreach (var acc in customerAccounts.Take(6))
            {
                var pickedBooks = faker.PickRandom(availableBooks, faker.Random.Int(2, 4));
                foreach (var book in pickedBooks)
                {
                    cartItems.Add(
                        new CartItem
                        {
                            AccountId = acc.Id,
                            BookId = book.Id,
                            Quantity = faker.Random.Int(1, 3),
                        }
                    );
                }
            }

            context.Set<CartItem>().AddRange(cartItems);
            await context.SaveChangesAsync(ct);
        }

        if (!await context.Set<Order>().AnyAsync(ct))
        {
            var customerAccounts = await context
                .Set<Account>()
                .Where(a => a.Role == AccountRole.Customer)
                .ToListAsync(ct);

            var addressesByAccount = await context
                .Set<Address>()
                .Where(a => a.IsDefault)
                .ToDictionaryAsync(a => a.AccountId, ct);

            var books = await context
                .Set<Book>()
                .Where(b => b.Status == BookStatus.Available && b.StockQuantity > 5)
                .ToListAsync(ct);

            var faker = new Faker("vi");
            var orders = new List<Order>();

            var scenarios = new (OrderStatus Status, PaymentMethod Method, PaymentStatus Payment)[]
            {
                (OrderStatus.Pending, PaymentMethod.CashOnDelivery, PaymentStatus.Pending),
                (OrderStatus.Pending, PaymentMethod.CreditCard, PaymentStatus.Pending),
                (OrderStatus.Confirmed, PaymentMethod.CashOnDelivery, PaymentStatus.Pending),
                (OrderStatus.Confirmed, PaymentMethod.CreditCard, PaymentStatus.Paid),
                (OrderStatus.Shipping, PaymentMethod.CashOnDelivery, PaymentStatus.Pending),
                (OrderStatus.Shipping, PaymentMethod.CreditCard, PaymentStatus.Paid),
                (OrderStatus.Delivered, PaymentMethod.CashOnDelivery, PaymentStatus.Paid),
                (OrderStatus.Delivered, PaymentMethod.CreditCard, PaymentStatus.Paid),
                (OrderStatus.Cancelled, PaymentMethod.CashOnDelivery, PaymentStatus.Pending),
                (OrderStatus.Cancelled, PaymentMethod.CreditCard, PaymentStatus.Refunded),
                (OrderStatus.Cancelled, PaymentMethod.CreditCard, PaymentStatus.Failed),
            };

            for (var i = 0; i < 25; i++)
            {
                var customer = faker.PickRandom(customerAccounts);
                var addr = addressesByAccount[customer.Id];
                var (Status, Method, Payment) = scenarios[i % scenarios.Length];

                var pickedBooks = faker.PickRandom(books, faker.Random.Int(1, 4)).ToList();
                var orderItems = pickedBooks
                    .Select(b => new OrderItem
                    {
                        BookId = b.Id,
                        Quantity = faker.Random.Int(1, 3),
                        ListPrice = b.ListPrice,
                        SalePrice = b.SalePrice,
                    })
                    .ToList();

                var subtotal = orderItems.Sum(x => x.SalePrice * x.Quantity);
                var shippingFee = subtotal >= 300_000 ? 0 : 30_000;

                orders.Add(
                    new Order
                    {
                        AccountId = customer.Id,
                        RecipientName = addr.RecipientName,
                        RecipientPhone = addr.RecipientPhone,
                        Street = addr.Street,
                        Ward = addr.Ward,
                        District = addr.District,
                        City = addr.City,
                        ShippingFee = shippingFee,
                        Status = Status,
                        PaymentMethod = Method,
                        PaymentStatus = Payment,
                        Items = orderItems,
                    }
                );
            }

            context.Set<Order>().AddRange(orders);
            await context.SaveChangesAsync(ct);
        }
    }
}
