export type SellerAccess = "loading" | "signed-out" | "not-seller" | "no-store" | "ok";

interface SellerAccessInput {
  isLoading: boolean;
  isProfileError: boolean;
  role: string | undefined;
  shopMissing: boolean;
}

export function resolveSellerAccess({
  isLoading,
  isProfileError,
  role,
  shopMissing,
}: SellerAccessInput): SellerAccess {
  if (isLoading) return "loading";
  if (isProfileError || !role) return "signed-out";
  if (role !== "OWNER") return "not-seller";
  if (shopMissing) return "no-store";
  return "ok";
}
