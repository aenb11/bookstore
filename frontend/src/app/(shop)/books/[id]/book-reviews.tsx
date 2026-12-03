import { getCurrentUser } from "@/lib/auth/dal";
import { getMyBookReview } from "@/lib/api/reviews";
import type { Review } from "@/lib/types";
import { ReviewsPanel } from "./reviews-panel";

export async function BookReviews({
  bookId,
  reviews,
}: {
  bookId: number;
  reviews: Review[];
}) {
  const user = await getCurrentUser();
  const isCustomer = user?.role === "customer";
  const ownReview = isCustomer ? await getMyBookReview(bookId) : null;

  return (
    <ReviewsPanel
      bookId={bookId}
      reviews={reviews}
      ownReview={ownReview}
      canReview={isCustomer}
      isSignedIn={user !== null}
    />
  );
}
