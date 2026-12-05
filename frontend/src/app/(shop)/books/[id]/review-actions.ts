"use server";

import { revalidatePath } from "next/cache";
import { bookstoreApiUrl } from "@/lib/api/config";
import { toReview } from "@/lib/api/reviews";
import { getAccessToken, requireRole } from "@/lib/auth/dal";
import type { Review } from "@/lib/types";

type ApiReview = {
  id: number;
  bookId: number;
  rating: number;
  comment: string | null;
  accountFullName: string;
  createdAt: string;
};

export type ReviewActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function authenticatedRequest(
  path: string,
  init: RequestInit,
): Promise<Response | { error: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(`${bookstoreApiUrl}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.text();
    let message = body || `${response.status} ${response.statusText}`;
    try {
      const problem: unknown = JSON.parse(body);
      if (typeof problem === "object" && problem !== null && "title" in problem && typeof problem.title === "string") {
        message = problem.title;
      }
    } catch {
      // Keep the response body as the error when it is not JSON.
    }
    return { error: `Review request failed (${response.status}): ${message}` };
  }
  return response;
}

function validateReview(bookId: number, rating: number, comment: string): string | null {
  if (!Number.isInteger(bookId) || bookId < 1) return "Invalid book.";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return "Choose a rating from 1 to 5 stars.";
  }
  if (typeof comment !== "string") return "Review comment must be text.";
  if (comment.length > 1000) return "Your review must be 1000 characters or fewer.";
  return null;
}

export async function createBookReview(
  bookId: number,
  rating: number,
  comment: string,
): Promise<ReviewActionResult<Review>> {
  await requireRole(["customer"], `/books/${bookId}`);
  const validationError = validateReview(bookId, rating, comment);
  if (validationError) return { ok: false, error: validationError };

  const response = await authenticatedRequest("/api/v1/reviews", {
    method: "POST",
    body: JSON.stringify({ bookId, rating, comment: comment.trim() || null }),
  });
  if ("error" in response) return { ok: false, error: response.error };

  const review: ApiReview = await response.json();
  revalidatePath(`/books/${bookId}`);
  return { ok: true, data: toReview(review) };
}

export async function updateBookReview(
  bookId: number,
  reviewId: number,
  rating: number,
  comment: string,
): Promise<ReviewActionResult<Review>> {
  await requireRole(["customer"], `/books/${bookId}`);
  const validationError = validateReview(bookId, rating, comment);
  if (validationError) return { ok: false, error: validationError };
  if (!Number.isInteger(reviewId) || reviewId < 1) return { ok: false, error: "Invalid review." };

  const response = await authenticatedRequest(`/api/v1/reviews/${reviewId}`, {
    method: "PUT",
    body: JSON.stringify({ rating, comment: comment.trim() || null }),
  });
  if ("error" in response) return { ok: false, error: response.error };

  const review: ApiReview = await response.json();
  revalidatePath(`/books/${bookId}`);
  return { ok: true, data: toReview(review) };
}

export async function deleteBookReview(
  bookId: number,
  reviewId: number,
): Promise<ReviewActionResult<null>> {
  await requireRole(["customer"], `/books/${bookId}`);
  if (!Number.isInteger(bookId) || bookId < 1) return { ok: false, error: "Invalid book." };
  if (!Number.isInteger(reviewId) || reviewId < 1) return { ok: false, error: "Invalid review." };

  const response = await authenticatedRequest(`/api/v1/reviews/${reviewId}`, { method: "DELETE" });
  if ("error" in response) return { ok: false, error: response.error };

  revalidatePath(`/books/${bookId}`);
  return { ok: true, data: null };
}
