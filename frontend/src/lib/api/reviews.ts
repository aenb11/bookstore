import "server-only";
import { bookstoreApiUrl } from "@/lib/api/config";
import { getAccessToken } from "@/lib/auth/dal";
import type { Review } from "@/lib/types";

type ApiReview = {
  id: number;
  bookId: number;
  rating: number;
  comment: string | null;
  accountFullName: string;
  createdAt: string;
};

type PagedResult<T> = {
  items: T[];
  totalPages: number;
};

export async function getBookReviews(bookId: number): Promise<Review[]> {
  const response = await fetch(
    `${bookstoreApiUrl}/api/v1/reviews/book/${bookId}?pageNumber=1&pageSize=50`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(`Unable to load reviews for book ${bookId}: ${response.status} ${response.statusText}`);
  }

  const result: PagedResult<ApiReview> = await response.json();
  return result.items.map(toReview);
}

export async function getMyBookReview(bookId: number): Promise<Review | null> {
  const token = await getAccessToken();
  if (!token) throw new Error("Unable to load your review: no Clerk session token is available.");

  for (let pageNumber = 1; ; pageNumber += 1) {
    const response = await fetch(
      `${bookstoreApiUrl}/api/v1/reviews/me?pageNumber=${pageNumber}&pageSize=50`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
    );
    if (!response.ok) {
      throw new Error(
        `Unable to load your review: ${response.status} ${response.statusText}`,
      );
    }

    const result: PagedResult<ApiReview> = await response.json();
    const review = result.items.find((item) => item.bookId === bookId);
    if (review) return toReview(review);
    if (pageNumber >= result.totalPages) return null;
  }
}

export function toReview(review: ApiReview): Review {
  return {
    id: String(review.id),
    author: review.accountFullName,
    rating: review.rating,
    content: review.comment ?? "Người dùng không để lại nhận xét.",
    comment: review.comment,
    createdAt: review.createdAt,
  };
}
