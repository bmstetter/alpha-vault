"use client";

import AppLayout from "@/components/AppLayout";

export default function GenerateNewLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
