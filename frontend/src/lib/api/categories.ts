import "server-only";
import { bookstoreApiUrl } from "@/lib/api/config";
import type { StorefrontCategory } from "@/lib/types";

type PagedResult<T> = {
  items: T[];
  totalPages: number;
};

export async function getCategories(): Promise<StorefrontCategory[]> {
  const categories: StorefrontCategory[] = [];
  let totalPages = 1;

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    const response = await fetch(
      `${bookstoreApiUrl}/api/v1/categories?pageNumber=${pageNumber}&pageSize=50`,
      { cache: "no-store" },
    );

    if (!response.ok) {
      throw new Error(`Unable to load categories: ${response.status} ${response.statusText}`);
    }

    const result: PagedResult<StorefrontCategory> = await response.json();
    categories.push(...result.items);
    totalPages = result.totalPages;
  }

  return categories;
}
