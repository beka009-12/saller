"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

export function useLogout(): () => void {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(() => {
    localStorage.removeItem("token");
    // Cached orders hold buyers' contacts and must not outlive the session
    queryClient.clear();
    router.replace("/register");
  }, [queryClient, router]);
}
