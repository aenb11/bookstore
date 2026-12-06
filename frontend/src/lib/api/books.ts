import "server-only";
import { bookstoreApiUrl } from "@/lib/api/config";
import type { CatalogParams } from "@/lib/catalog";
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
  pageNumber: number;
  totalCount: number;
  totalPages: number;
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
  return result.items.map(toStorefrontBook);
}

const catalogSort: Record<string, { sortBy: string; sortOrder: string }> = {
  popular: { sortBy: "Rating", sortOrder: "Descending" },
  bestselling: { sortBy: "SoldCount", sortOrder: "Descending" },
  newest: { sortBy: "PublicationYear", sortOrder: "Descending" },
  "price-asc": { sortBy: "Price", sortOrder: "Ascending" },
  "price-desc": { sortBy: "Price", sortOrder: "Descending" },
};

export async function searchBooks(params: CatalogParams) {
  const requestedPage = Number(params.page);
  const pageNumber = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const sort = catalogSort[params.sort ?? ""] ?? {
    sortBy: "CreatedAt",
    sortOrder: "Descending",
  };
  const query = new URLSearchParams({
    keyword: params.q?.trim() ?? "",
    pageNumber: String(pageNumber),
    pageSize: "12",
    sortBy: sort.sortBy,
    sortOrder: sort.sortOrder,
  });
  if (params.categoryId && Number.isInteger(Number(params.categoryId))) {
    query.set("categoryId", params.categoryId);
  }
  if (params.min && Number.isFinite(Number(params.min))) {
    query.set("priceFrom", params.min);
  }
  if (params.max && Number.isFinite(Number(params.max))) {
    query.set("priceTo", params.max);
  }
  if (params.rating && Number.isFinite(Number(params.rating))) {
    query.set("averageRatingFrom", params.rating);
  }
  if (params.stock) query.set("isOnStock", "true");
  if (params.sale) query.set("isDiscounted", "true");

  const response = await fetch(`${bookstoreApiUrl}/api/v1/books?${query}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to search books: ${response.status} ${response.statusText}`);
  }

  const result: PagedResult<ApiBookSummary> = await response.json();
  return {
    items: result.items.map(toStorefrontBook),
    total: result.totalCount,
    page: result.pageNumber,
    totalPages: Math.max(1, result.totalPages),
  };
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

export async function getBookDetail(id: number): Promise<ApiBookDetail | null> {
  const response = await fetch(`${bookstoreApiUrl}/api/v1/books/${id}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Unable to load book ${id}: ${response.status} ${response.statusText}`);
  }

  return response.json();
}
