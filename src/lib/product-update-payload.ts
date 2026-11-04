import type {
  CreateProductInput,
  CreateProductInputGender,
  CreateProductInputSeason,
  ProductVariantInput,
} from "@/src/api/generated/models";

export interface ProductEditForm {
  title: string;
  description: string;
  price: string;
  newPrice: string;
  brandName: string;
  material: string;
  gender: CreateProductInputGender | "";
  season: CreateProductInputSeason | "";
  variants: ProductVariantInput[];
}

// null clears a value on the server, undefined would leave the old one in place
export function buildProductUpdatePayload(
  form: ProductEditForm,
  categoryId: number,
): CreateProductInput {
  return {
    categoryId,
    title: form.title.trim(),
    description: form.description.trim(),
    price: Number(form.price),
    newPrice: form.newPrice ? Number(form.newPrice) : null,
    brandName: form.brandName.trim() || null,
    material: form.material.trim() || null,
    gender: form.gender || "UNISEX",
    season: form.season || "ALL_SEASON",
    variants: form.variants,
  };
}
