"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Star, Trash2, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RatingStars } from "@/components/book/rating-stars";
import { formatDate } from "@/lib/format";
import type { Review } from "@/lib/types";
import { createBookReview, deleteBookReview, updateBookReview } from "./review-actions";

type ReviewsPanelProps = {
  bookId: number;
  reviews: Review[];
  ownReview: Review | null;
  canReview: boolean;
  isSignedIn: boolean;
};

export function ReviewsPanel({
  bookId,
  reviews: initialReviews,
  ownReview: initialOwnReview,
  canReview,
  isSignedIn,
}: ReviewsPanelProps) {
  const router = useRouter();
  const [reviews, setReviews] = useState(() => {
    if (initialOwnReview && !initialReviews.some((review) => review.id === initialOwnReview.id)) {
      return [initialOwnReview, ...initialReviews];
    }
    return initialReviews;
  });
  const [ownReview, setOwnReview] = useState(initialOwnReview);
  const [rating, setRating] = useState(initialOwnReview?.rating ?? 5);
  const [comment, setComment] = useState(initialOwnReview?.comment ?? "");
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const savedReview = ownReview
        ? await updateBookReview(bookId, Number(ownReview.id), rating, comment)
        : await createBookReview(bookId, rating, comment);
      if (!savedReview.ok) {
        setError(savedReview.error);
        return;
      }

      setOwnReview(savedReview.data);
      setReviews((current) => [
        savedReview.data,
        ...current.filter((review) => review.id !== savedReview.data.id),
      ]);
      setEditing(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể lưu đánh giá.");
    } finally {
      setPending(false);
    }
  }

  async function removeReview() {
    if (!ownReview || !window.confirm("Bạn có chắc muốn xóa đánh giá này không?")) return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteBookReview(bookId, Number(ownReview.id));
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setReviews((current) => current.filter((review) => review.id !== ownReview.id));
      setOwnReview(null);
      setRating(5);
      setComment("");
      setEditing(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể xóa đánh giá.");
    } finally {
      setPending(false);
    }
  }

  function startEditing() {
    if (!ownReview) return;
    setRating(ownReview.rating);
    setComment(ownReview.comment ?? "");
    setError(null);
    setEditing(true);
  }

  return (
    <div className="space-y-5">
      {canReview ? (
        ownReview && !editing ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={startEditing} disabled={pending}>
              <Pencil /> Sửa đánh giá của bạn
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={removeReview} disabled={pending}>
              <Trash2 /> Xóa
            </Button>
          </div>
        ) : (
          <form onSubmit={submitReview} className="space-y-3 rounded-lg border p-4">
            <h3 className="font-medium">{ownReview ? "Chỉnh sửa đánh giá" : "Viết đánh giá"}</h3>
            <div className="space-y-2">
              <Label>Đánh giá của bạn</Label>
              <div className="flex items-center gap-1" role="group" aria-label="Chọn số sao">
                {Array.from({ length: 5 }, (_, index) => {
                  const value = index + 1;
                  return (
                    <button
                      key={value}
                      type="button"
                      className="rounded-sm p-1 text-rating outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`${value} sao`}
                      aria-pressed={rating === value}
                      onClick={() => setRating(value)}
                      disabled={pending}
                    >
                      <Star className="size-5" fill={value <= rating ? "currentColor" : "none"} />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`review-comment-${bookId}`}>Nhận xét (không bắt buộc)</Label>
              <Textarea
                id={`review-comment-${bookId}`}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder="Chia sẻ cảm nhận của bạn về cuốn sách..."
                disabled={pending}
              />
              <p className="text-right text-xs text-muted-foreground">{comment.length}/1000</p>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={pending}>
                {pending && <LoaderCircle className="animate-spin" />}
                {ownReview ? "Lưu thay đổi" : "Gửi đánh giá"}
              </Button>
              {ownReview && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setError(null);
                  }}
                  disabled={pending}
                >
                  <X /> Hủy
                </Button>
              )}
            </div>
          </form>
        )
      ) : !isSignedIn ? (
        <p className="text-sm text-muted-foreground">
          <Link
            href={`/login?redirect_url=${encodeURIComponent(`/books/${bookId}`)}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Đăng nhập
          </Link>{" "}
          để viết đánh giá.
        </p>
      ) : null}

      {error && canReview && ownReview && !editing && (
        <p role="alert" className="text-sm text-destructive">{error}</p>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có đánh giá nào.</p>
      ) : (
        reviews.map((review) => (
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
                {ownReview?.id === review.id && (
                  <span className="text-xs text-muted-foreground">Đánh giá của bạn</span>
                )}
              </div>
              {review.content.trim() && (
                <p className="text-sm leading-relaxed">{review.content}</p>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  );
}
