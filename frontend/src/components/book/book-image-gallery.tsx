"use client";

import Image from "next/image";
import { useState } from "react";
import { BookCover } from "@/components/book/book-cover";
import type { Book } from "@/lib/types";

type BookImage = {
  url: string;
  sortOrder: number;
};

export function BookImageGallery({
  book,
  images,
}: {
  book: Book;
  images: BookImage[];
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = images[selectedIndex];

  return (
    <div>
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-md bg-background shadow">
        {selectedImage ? (
          <div className="relative aspect-[2/3]">
            <Image
              src={selectedImage.url}
              alt={`${book.title} — ảnh ${selectedIndex + 1}`}
              fill
              sizes="(max-width: 768px) 80vw, 400px"
              unoptimized
              className="object-cover"
            />
          </div>
        ) : (
          <BookCover book={book} size="lg" />
        )}
      </div>

      {images.length > 0 && (
        <div
          aria-label="Ảnh xem trước"
          className="mt-4 flex gap-3 overflow-x-auto pb-2"
          role="group"
        >
          {images.map((image, index) => (
            <button
              key={`${image.url}-${image.sortOrder}`}
              type="button"
              aria-label={`Xem ảnh ${index + 1} của ${book.title}`}
              aria-pressed={selectedIndex === index}
              onClick={() => setSelectedIndex(index)}
              className={`relative size-20 shrink-0 overflow-hidden rounded-md border-2 bg-background transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                selectedIndex === index
                  ? "border-primary"
                  : "border-border hover:border-primary/60"
              }`}
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="80px"
                unoptimized
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
