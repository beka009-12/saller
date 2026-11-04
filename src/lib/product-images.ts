export const MAX_PRODUCT_IMAGES = 8;

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export const IMAGE_INPUT_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");

interface ProductWithImages {
  productImages?: { url?: string }[] | null;
}

export function productImageUrls(product: ProductWithImages): string[] {
  return (product.productImages ?? [])
    .map((image) => image.url)
    .filter((url): url is string => Boolean(url));
}

export function splitImageFiles(
  files: File[],
  freeSlots: number,
): { accepted: File[]; rejected: number } {
  const accepted = files
    .filter((file) => ALLOWED_IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_SIZE_BYTES)
    .slice(0, Math.max(freeSlots, 0));

  return { accepted, rejected: files.length - accepted.length };
}
