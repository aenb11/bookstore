import "server-only";
import { bookstoreApiUrl } from "@/lib/api/config";
import type { StorefrontBook } from "@/lib/types";

type ApiBookSummary = {
  id: number;
  thumbnailUrl: string;
  title: string;
  categoryId: number;
  categoryName: string;
  authorName: string;
  publisherName: string;
  description: string | null;
  listPrice: number;
  salePrice: number;
  stockQuantity: number;
  totalReviews: number;
  averageRating: number;
  soldCount: number;
};

type PagedResult<T> = {
  items: T[];
};

export type ApiBookDetail = {
  id: number;
  isbn: string | null;
  title: string;
  category: { id: number; name: string };
  serie: { id: number; name: string; description: string | null } | null;
  publisher: { id: number; name: string };
  publicationYear: number;
  language: string;
  pageCount: number;
  coverType: string;
  weight: number;
  ageGroup: string;
  listPrice: number;
  salePrice: number;
  stockQuantity: number;
  description: string | null;
  totalReviews: number;
  averageRating: number;
  soldCount: number;
  authors: { id: number; fullName: string; role: string }[];
  images: { url: string; sortOrder: number }[];
  tags: { name: string }[];
};

export async function getHomepageBooks(): Promise<StorefrontBook[]> {
  const response = await fetch(
    `${bookstoreApiUrl}/api/v1/books?pageNumber=1&pageSize=50&sortBy=SoldCount`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(`Unable to load homepage books: ${response.status} ${response.statusText}`);
  }

  const result: PagedResult<ApiBookSummary> = await response.json();
  return result.items.map((book) => ({
    id: String(book.id),
    slug: String(book.id),
    title: book.title,
    author: book.authorName,
    publisher: book.publisherName,
    categoryId: String(book.categoryId),
    categoryName: book.categoryName,
    price: book.salePrice,
    originalPrice: book.salePrice < book.listPrice ? book.listPrice : undefined,
    rating: book.averageRating,
    reviewCount: book.totalReviews,
    soldCount: book.soldCount,
    stock: book.stockQuantity,
    description: book.description ?? "",
    thumbnailUrl: book.thumbnailUrl || null,
  }));
}

export async function getBookDetail(id: number): Promise<ApiBookDetail | null> {
  const response = await fetch(`${bookstoreApiUrl}/api/v1/books/${id}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Unable to load book ${id}: ${response.status} ${response.statusText}`);
  }

  return response.json();
}
