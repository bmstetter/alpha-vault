"use client";

import GenerateNew from "@/components/GenerateNew";
import { useState } from "react";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main style={{ padding: 16 }}>
      <GenerateNew onQRCodeCreated={() => setRefreshKey(prev => prev + 1)} />
    </main>
  );
}