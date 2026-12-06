import "server-only";
import { bookstoreApiUrl } from "@/lib/api/config";
import { PAGE_SIZE, type CatalogParams } from "@/lib/catalog";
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
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  items: T[];
};

type BookCatalogResult = {
  page: number;
  total: number;
  totalPages: number;
  items: StorefrontBook[];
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

export async function getBookCatalog(params: CatalogParams): Promise<BookCatalogResult> {
  const query = new URLSearchParams({
    pageNumber: String(parsePositiveInteger(params.page, 1)),
    pageSize: String(PAGE_SIZE),
    sortBy: "Rating",
    sortOrder: "Descending",
  });
  const keyword = params.q?.trim();
  if (keyword) query.set("keyword", keyword);

  const categoryId = parsePositiveInteger(params.category);
  if (categoryId) query.set("categoryId", String(categoryId));

  const minPrice = parseNonNegativeInteger(params.min);
  if (minPrice !== undefined && minPrice > 0) query.set("priceFrom", String(minPrice));

  const maxPrice = parseNonNegativeInteger(params.max);
  if (maxPrice !== undefined) query.set("priceTo", String(maxPrice));

  const rating = Number(params.rating);
  if (Number.isFinite(rating) && rating > 0) query.set("averageRatingFrom", String(rating));
  if (params.stock) query.set("isOnStock", "true");
  if (params.sale) query.set("isDiscounted", "true");

  switch (params.sort) {
    case "bestselling":
      query.set("sortBy", "SoldCount");
      break;
    case "newest":
      query.set("sortBy", "PublicationYear");
      break;
    case "price-asc":
      query.set("sortBy", "Price");
      query.set("sortOrder", "Ascending");
      break;
    case "price-desc":
      query.set("sortBy", "Price");
      break;
  }

  const response = await fetch(`${bookstoreApiUrl}/api/v1/books?${query}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to search books: ${response.status} ${response.statusText}`);
  }

  const result: PagedResult<ApiBookSummary> = await response.json();
  return {
    page: result.pageNumber,
    total: result.totalCount,
    totalPages: result.totalPages,
    items: result.items.map(toStorefrontBook),
  };
}

export async function getHomepageBooks(): Promise<StorefrontBook[]> {
  const response = await fetch(
    `${bookstoreApiUrl}/api/v1/books?pageNumber=1&pageSize=50&sortBy=SoldCount`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(`Unable to load homepage books: ${response.status} ${response.statusText}`);
  }

  const result: PagedResult<ApiBookSummary> = await response.json();
  return result.items.map(toStorefrontBook);
}

function toStorefrontBook(book: ApiBookSummary): StorefrontBook {
  return {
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
  };
}

function parsePositiveInteger(value: string | undefined, fallback?: number): number | undefined {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseNonNegativeInteger(value: string | undefined): number | undefined {
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

export async function getBookDetail(id: number): Promise<ApiBookDetail | null> {
  const response = await fetch(`${bookstoreApiUrl}/api/v1/books/${id}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Unable to load book ${id}: ${response.status} ${response.statusText}`);
  }

  return response.json();
}
