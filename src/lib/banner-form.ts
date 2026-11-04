import type { BannerTheme, CreateBannerInput, PromoType } from "@/src/api/generated/models";

export type PromotionChoice = PromoType | "NONE";

export interface BannerFormState {
  title: string;
  subtitle: string;
  imageUrl: string;
  theme: BannerTheme;
  promotionType: PromotionChoice;
  value: string;
  endAt: string;
  productIds: number[];
  promoCode: string;
}

const MAX_PERCENT = 90;

export function bannerFormError(form: BannerFormState): string | null {
  if (!form.title.trim()) return "Укажите заголовок";
  if (!form.endAt) return "Укажите дату окончания";
  if (form.promotionType === "NONE") return null;

  const value = Number(form.value);
  if (form.promotionType === "PERCENT" && !(value >= 1 && value <= MAX_PERCENT)) {
    return `Скидка должна быть от 1 до ${MAX_PERCENT}%`;
  }
  if (form.promotionType === "FIXED_PRICE" && !(value > 0)) return "Укажите цену";
  if (form.productIds.length === 0) return "Выберите товары для акции";
  return null;
}

export function buildBannerPayload(form: BannerFormState): CreateBannerInput {
  return {
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    theme: form.theme,
    endAt: form.endAt,
    ...(form.imageUrl && { imageUrl: form.imageUrl }),
    ...(form.promoCode.trim() && { promoCode: form.promoCode.trim() }),
    ...(form.promotionType !== "NONE" && {
      promotion: {
        type: form.promotionType,
        value: Number(form.value),
        productIds: form.productIds,
      },
    }),
  };
}

interface PromotionValue {
  type?: PromoType;
  value?: string | number;
}

export function promotionLabel(promotion: PromotionValue | null | undefined): string {
  if (!promotion?.type) return "Без скидки";
  const value = Number(promotion.value);
  return promotion.type === "PERCENT" ? `−${value}%` : `${value.toLocaleString("ru-RU")} сом`;
}
