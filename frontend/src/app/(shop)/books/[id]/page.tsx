import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, RotateCcw, Truck } from "lucide-react";
import { BookCard } from "@/components/book/book-card";
import { BookCover } from "@/components/book/book-cover";
import { PriceTag } from "@/components/book/price-tag";
import { PurchasePanel } from "@/components/book/purchase-panel";
import { RatingStars } from "@/components/book/rating-stars";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/format";
import { LOW_STOCK_THRESHOLD, books, getCategory } from "@/lib/mock-data";
import { getBookDetail } from "@/lib/api/books";
import { getBookReviews } from "@/lib/api/reviews";
import type { Book } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const apiBook = await getBookDetail(Number(id));
  if (!apiBook) return {};
  return { title: apiBook.title, description: apiBook.description?.slice(0, 155) };
}

export default async function BookDetailPage({ params }: Props) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const [apiBook, bookReviews] = await Promise.all([
    getBookDetail(Number(id)),
    getBookReviews(Number(id)),
  ]);
  if (!apiBook) notFound();

  const book = toBook(apiBook);
  const coverImage = [...apiBook.images].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  const mockCategory =
    getCategory(book.categoryId) ??
    books
      .map((item) => getCategory(item.categoryId))
      .find((item) => item?.name === apiBook.category.name);
  const category = mockCategory ?? {
    id: String(apiBook.category.id),
    slug: "",
    name: apiBook.category.name,
    description: "",
  };
  const categoryHref = category.slug ? `/books?category=${category.slug}` : "/books";
  const related = books.filter((b) => b.categoryId === book.categoryId && b.id !== book.id).slice(0, 5);
  const details = [
    ["Tác giả", apiBook.authors.map((author) => author.fullName).join(", ") || "Không rõ"],
    ["Nhà xuất bản", apiBook.publisher.name],
    ["Năm xuất bản", String(apiBook.publicationYear)],
    ["Số trang", String(apiBook.pageCount)],
    ["ISBN", apiBook.isbn ?? "Không có"],
    ["Ngôn ngữ", apiBook.language],
    ["Danh mục", apiBook.category.name],
  ];

  return (
    <div className="container-page py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Trang chủ</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={categoryHref}>{category.name}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="line-clamp-1">{book.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-4 grid gap-10 rounded-xl bg-card p-4 sm:p-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="rounded-2xl bg-muted/60 px-[18%] py-[12%] md:sticky md:top-32 md:self-start">
          <BookCover book={book} imageUrl={coverImage?.url} size="lg" />
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <Link
              href={categoryHref}
              className="text-sm font-semibold tracking-wider text-primary uppercase hover:underline"
            >
              {category.name}
            </Link>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{book.title}</h1>
            <p className="text-muted-foreground">
              <span className="text-foreground">{book.author}</span>
              {book.translator && <> · Dịch: {book.translator}</>}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <RatingStars rating={book.rating} size="md" />
              <span>
                <strong>{book.rating.toFixed(1)}</strong>{" "}
                <span className="text-muted-foreground">({book.reviewCount.toLocaleString("vi-VN")} đánh giá)</span>
              </span>
              <span className="text-muted-foreground">Đã bán {book.soldCount.toLocaleString("vi-VN")}</span>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border bg-card p-5">
            <PriceTag price={book.price} originalPrice={book.originalPrice} size="lg" />
            <p className="text-sm">
              {book.stock === 0 ? (
                <span className="font-medium text-destructive">Tạm hết hàng</span>
              ) : book.stock <= LOW_STOCK_THRESHOLD ? (
                <span className="font-medium text-primary">Chỉ còn {book.stock} cuốn — đặt ngay kẻo lỡ</span>
              ) : (
                <span className="text-emerald-700">Còn hàng</span>
              )}
            </p>
            <PurchasePanel book={book} />
          </div>

          <ul className="grid gap-3 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-primary" /> Giao 2–4 ngày
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="size-4 text-primary" /> Đổi trả 7 ngày
            </li>
            <li className="flex items-center gap-2">
              <BadgeCheck className="size-4 text-primary" /> Sách chính hãng
            </li>
          </ul>

          <Separator />

          <Tabs defaultValue="description">
            <TabsList>
              <TabsTrigger value="description">Mô tả</TabsTrigger>
              <TabsTrigger value="details">Thông tin chi tiết</TabsTrigger>
              <TabsTrigger value="reviews">Đánh giá ({bookReviews.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="description" className="pt-4">
              <p className="max-w-prose leading-relaxed text-pretty">{book.description}</p>
            </TabsContent>
            <TabsContent value="details" className="pt-4">
              <dl className="grid max-w-lg grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
                {details.map(([term, value]) => (
                  <div key={term} className="contents">
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </TabsContent>
            <TabsContent value="reviews" className="space-y-5 pt-4">
              {bookReviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có đánh giá nào.</p>
              ) : (
                bookReviews.map((review) => (
                  <article key={review.id} className="flex gap-3">
                    <Avatar>
                      <AvatarFallback>{review.author.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-3">
                        <p className="font-medium">{review.author}</p>
                        <RatingStars rating={review.rating} />
                        <time dateTime={review.createdAt} className="text-xs text-muted-foreground">
                          {formatDate(review.createdAt)}
                        </time>
                      </div>
                      <p className="text-sm leading-relaxed">{review.content}</p>
                    </div>
                  </article>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-4 rounded-xl bg-card p-4 sm:p-6">
          <h2 id="related-heading" className="mb-6 text-2xl font-semibold sm:text-3xl">
            Có thể bạn cũng thích
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {related.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function toBook(apiBook: NonNullable<Awaited<ReturnType<typeof getBookDetail>>>): Book {
  const authors = apiBook.authors.filter((author) => author.role === "Author");
  const translators = apiBook.authors.filter((author) => author.role === "Translator");
  return {
    id: String(apiBook.id),
    slug: String(apiBook.id),
    title: apiBook.title,
    author: authors[0]?.fullName ?? apiBook.authors[0]?.fullName ?? "Không rõ tác giả",
    translator: translators.map((author) => author.fullName).join(", ") || undefined,
    publisher: apiBook.publisher.name,
    publishedYear: apiBook.publicationYear,
    pages: apiBook.pageCount,
    categoryId: String(apiBook.category.id),
    price: apiBook.salePrice,
    originalPrice: apiBook.salePrice < apiBook.listPrice ? apiBook.listPrice : undefined,
    rating: apiBook.averageRating,
    reviewCount: apiBook.totalReviews,
    soldCount: apiBook.soldCount,
    stock: apiBook.stockQuantity,
    description: apiBook.description ?? "",
    isbn: apiBook.isbn ?? "",
    thumbnailUrl: [...apiBook.images].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? null,
  };
}
