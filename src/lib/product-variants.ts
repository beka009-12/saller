import type { ProductVariant, ProductVariantInput } from "@/src/api/generated/models";

export interface VariantDraft {
  stockCount: string;
  price?: number | null;
  sku?: string | null;
}

export type VariantDrafts = Record<string, VariantDraft>;

export const variantKey = (size: string, color: string): string => JSON.stringify([size, color]);

export function draftsFromVariants(variants: ProductVariant[] | undefined): VariantDrafts {
  const drafts: VariantDrafts = {};
  for (const { size, color, stockCount, price, sku } of variants ?? []) {
    if (!size || !color) continue;
    drafts[variantKey(size, color)] = {
      stockCount: String(stockCount ?? 0),
      ...(price != null && { price }),
      ...(sku != null && { sku }),
    };
  }
  return drafts;
}

// Price and SKU pass through untouched: the API replaces the whole list, so leaving them out would erase them
export function buildVariantInputs(
  sizes: string[],
  colors: string[],
  drafts: VariantDrafts,
): ProductVariantInput[] {
  return sizes.flatMap((size) =>
    colors.map((color) => {
      const { stockCount, ...rest } = drafts[variantKey(size, color)] ?? { stockCount: "" };
      return { size, color, stockCount: Number(stockCount) || 0, ...rest };
    }),
  );
}
