"use client";
import { useMemo } from "react";
import { isAxiosError } from "axios";
import { useGetUserProfile } from "@/src/api/generated/endpoints/user/user";
import { useGetShopsMy } from "@/src/api/generated/endpoints/shops/shops";
import { resolveSellerAccess } from "@/src/lib/seller-access";

export function useCurrentSeller() {
  const {
    data: profileData,
    isLoading: profileLoading,
    isError,
  } = useGetUserProfile();
  const { data: shopData, isLoading: shopLoading, error: shopError } = useGetShopsMy();

  const user = profileData?.user;
  const shop = (shopData as any)?.shop ?? null;
  const shopMissing = isAxiosError(shopError) && shopError.response?.status === 404;

  const data = useMemo(
    () =>
      user
        ? { user: { ...user, stores: shop ? [shop] : [] } }
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, shopData],
  );

  const isLoading = profileLoading || shopLoading;

  return {
    data,
    isLoading,
    isError,
    access: resolveSellerAccess({
      isLoading,
      isProfileError: isError,
      role: user?.role,
      shopMissing,
    }),
  };
}
