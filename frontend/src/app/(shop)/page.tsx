import Link from "next/link";
import { Suspense } from "react";
import {
  Atom,
  BookHeart,
  Brain,
  ChevronRight,
  Globe,
  Landmark,
  Rabbit,
  Sprout,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { BookCard } from "@/components/book/book-card";
import { BookCover } from "@/components/book/book-cover";
import { type Banner, BannerCarousel } from "@/components/shop/home/banner-carousel";
import { FlashSale } from "@/components/shop/home/flash-sale";
import { Ranking } from "@/components/shop/home/ranking";
import { getHomepageBooks } from "@/lib/api/books";
import { getCategories } from "@/lib/api/categories";
import { categories } from "@/lib/mock-data";
import type { StorefrontBook, StorefrontCategory } from "@/lib/types";

const categoryIcons: Record<string, LucideIcon> = {
  c1: BookHeart,
  c2: Globe,
  c3: TrendingUp,
  c4: Sprout,
  c5: Rabbit,
  c6: Landmark,
  c7: Atom,
  c8: Brain,
};

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-16 text-center text-sm text-muted-foreground" role="status">
          Đang tải sách...
        </div>
      }
    >
      <HomepageBooks />
    </Suspense>
  );
}

async function HomepageBooks() {
  const [books, storefrontCategories] = await Promise.all([getHomepageBooks(), getCategories()]);
  const bestsellers = [...books].sort((a, b) => b.soldCount - a.soldCount);
  const onSale = books.filter((book) => book.originalPrice).slice(0, 6);
  const categoryBooks = new Map<string, StorefrontBook[]>();

  for (const book of books) {
    const group = categoryBooks.get(book.categoryId) ?? [];
    group.push(book);
    categoryBooks.set(book.categoryId, group);
  }

  const rankingGroups = [...categoryBooks.values()]
    .map((group) => ({
      category: {
        id: group[0].categoryId,
        slug: group[0].categoryId,
        name: group[0].categoryName,
        description: categories.find((category) => category.name === group[0].categoryName)?.description ?? "",
      },
      books: [...group].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5),
    }))
    .sort((a, b) => (b.books[0]?.soldCount ?? 0) - (a.books[0]?.soldCount ?? 0))
    .slice(0, 4);

  const banners: Banner[] = [
    {
      title: "Sách bán chạy",
      subtitle: "Những cuốn sách được độc giả lựa chọn nhiều nhất.",
      href: "/books",
      className: "bg-primary text-primary-foreground",
      books: bestsellers.slice(0, 3),
    },
    {
      title: "Ưu đãi đang chờ bạn",
      subtitle: "Khám phá các đầu sách đang có giá tốt.",
      href: "/books?sale=1",
      className: "bg-[oklch(0.32_0.06_255)] text-white",
      books: onSale.slice(0, 3),
    },
    {
      title: "Được độc giả yêu thích",
      subtitle: "Khám phá thêm những cuốn sách được quan tâm.",
      href: "/books",
      className: "bg-[oklch(0.86_0.12_85)] text-foreground",
      books: books.slice(0, 3),
    },
  ].filter((banner) => banner.books.length > 0);

  return (
    <div className="container-page space-y-4 py-4">
      {/* Category menu + banners */}
      <section className="grid gap-4 lg:h-80 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
        <nav aria-label="Danh mục sản phẩm" className="hidden rounded-xl bg-card py-2 lg:block">
          <p className="px-4 pt-1 pb-2 text-sm font-bold">Danh mục sản phẩm</p>
          <ul>
            {storefrontCategories.map((category) => {
              const Icon = getCategoryIcon(category);
              return (
                <li key={category.id}>
                  <Link
                    href={`/books?category=${category.id}`}
                    className="flex items-center gap-3 px-4 py-1.5 text-sm hover:bg-muted hover:text-primary"
                  >
                    {Icon && <Icon className="size-4 text-muted-foreground" />}
                    {category.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {banners.length > 0 ? (
          <BannerCarousel banners={banners} />
        ) : (
          <div className="grid min-h-56 place-items-center rounded-xl bg-card text-sm text-muted-foreground lg:h-full">
            Chưa có sách để hiển thị.
          </div>
        )}
        {bestsellers.length > 0 && (
          <div className="hidden grid-rows-2 gap-4 lg:grid">
            <SideBanner
              href={`/books/${bestsellers[0].slug}`}
              title="Sách nổi bật"
              note="Được độc giả yêu thích"
              className="bg-[oklch(0.93_0.04_160)]"
              book={bestsellers[0]}
            />
            {bestsellers[1] && (
              <SideBanner
                href={`/books/${bestsellers[1].slug}`}
                title="Thành viên mới"
                note="Khám phá sách dành cho bạn"
                className="bg-secondary"
                book={bestsellers[1]}
              />
            )}
          </div>
        )}
      </section>

      {/* Quick categories (mobile & tablet) */}
      <nav aria-label="Danh mục" className="rounded-xl bg-card p-3 lg:hidden">
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {storefrontCategories.map((category) => {
            const Icon = getCategoryIcon(category);
            return (
              <li key={category.id}>
                <Link href={`/books?category=${category.id}`} className="flex flex-col items-center gap-1.5 text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-secondary text-secondary-foreground">
                    {Icon && <Icon className="size-5" />}
                  </span>
                  <span className="text-xs leading-tight">{category.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {onSale.length > 0 && <FlashSale books={onSale} />}

      {rankingGroups.length > 0 && <Ranking groups={rankingGroups} />}

      <section aria-labelledby="suggest-heading">
        <div className="flex items-center justify-between rounded-t-xl border-b bg-card px-4 py-3">
          <h2 id="suggest-heading" className="text-lg font-bold">
            Gợi ý hôm nay
          </h2>
          <Link href="/books" className="flex items-center text-sm font-medium text-primary">
            Xem tất cả <ChevronRight className="size-4" />
          </Link>
        </div>
        {books.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {books.slice(0, 18).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <p className="rounded-b-xl bg-card py-12 text-center text-sm text-muted-foreground">
            Chưa có sách để hiển thị.
          </p>
        )}
        <div className="flex justify-center pt-4">
          <Link
            href="/books"
            className="rounded-full border border-primary bg-card px-10 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
          >
            Xem thêm
          </Link>
        </div>
      </section>
    </div>
  );
}

function getCategoryIcon(category: StorefrontCategory): LucideIcon | undefined {
  const mockCategory = categories.find((item) => item.name === category.name);
  return mockCategory ? categoryIcons[mockCategory.id] : undefined;
}

function SideBanner({
  href,
  title,
  note,
  className,
  book,
}: {
  href: string;
  title: string;
  note: string;
  className: string;
  book: StorefrontBook;
}) {
  return (
    <Link href={href} className={`flex items-center justify-between gap-3 overflow-hidden rounded-xl px-5 ${className}`}>
      <div>
        <p className="font-bold">{title}</p>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <div className="w-16 shrink-0 rotate-6">
        <BookCover book={book} size="sm" />
      </div>
    </Link>
  );
}
