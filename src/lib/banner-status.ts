export type BannerDisplayStatus =
  | "ACTIVE"
  | "AWAITING_PAYMENT"
  | "PENDING"
  | "REJECTED"
  | "FINISHED";

interface BannerStatusInput {
  status?: string;
  slot?: { paidAt?: string | null; endAt?: string } | null;
}

export function bannerDisplayStatus(
  banner: BannerStatusInput,
  now: Date = new Date(),
): BannerDisplayStatus {
  if (banner.status === "REJECTED") return "REJECTED";
  if (banner.slot?.endAt && new Date(banner.slot.endAt) <= now) return "FINISHED";
  if (banner.status === "PENDING") return "PENDING";
  // Buyers only see a banner once its slot is paid
  return banner.slot?.paidAt ? "ACTIVE" : "AWAITING_PAYMENT";
}

export function canCancelBanner(banner: BannerStatusInput, now: Date = new Date()): boolean {
  const status = bannerDisplayStatus(banner, now);
  return status !== "REJECTED" && status !== "FINISHED";
}
