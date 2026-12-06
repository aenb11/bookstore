export const PAGE_SIZE = 12;
export const PRICE_MAX = 300000;

export const sortOptions = [
  { value: "popular", label: "Phổ biến" },
  { value: "bestselling", label: "Bán chạy" },
  { value: "newest", label: "Mới nhất" },
  { value: "price-asc", label: "Giá thấp đến cao" },
  { value: "price-desc", label: "Giá cao đến thấp" },
] as const;

export type CatalogParams = {
  q?: string;
  category?: string;
  sort?: string;
  sale?: string;
  min?: string;
  max?: string;
  rating?: string;
  stock?: string;
  page?: string;
};
