
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

// Do NOT configure Amplify here. It's already done once in ClientProviders.
const client = generateClient<Schema>();

export default function AssetPage() {
  const { shortId } = useParams() as { shortId: string };
  const router = useRouter();

  const [record, setRecord] = React.useState<Schema["QRCode"]["type"] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await client.models.QRCode.get(
          { shortId },
          { authMode: "userPool" } //  use the user’s Cognito JWT (not IAM)
        );
        if (cancelled) return;
        if (!res.data) {
          // In a client component we can't call notFound(), so either show a message or redirect:
          setError("Asset not found");
        } else {
          setRecord(res.data);
        }
      } catch (e: any) {
        if (!cancelled) return;
        setError(e?.message ?? "Failed to load asset");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shortId]);

  if (loading) return <main style={{ padding: 32 }}>Loading…</main>;
  if (error)
    return (
      <main style={{ padding: 32, color: "crimson" }}>
        <p><strong>Error:</strong> {error}</p>
        <button onClick={() => router.back()} style={{ marginTop: 12 }}>
          Go Back
        </button>
      </main>
    );

  // record is guaranteed at this point
  return (
    <main style={{ padding: 32 }}>
      <h1>QR Code Asset</h1>
      <p><strong>ID:</strong> {record!.shortId}</p>
      <p><strong>URL:</strong> {record!.text}</p>
      <p><strong>Category:</strong> {record!.category}</p>
      <p><strong>Start Date:</strong> {record!.startDate ? new Date(record!.startDate).toLocaleString() : "—"}</p>
      <p><strong>End Date:</strong> {record!.endDate ? new Date(record!.endDate).toLocaleString() : "—"}</p>
      <p><strong>Community:</strong> {record!.context ?? "—"}</p>

      <img
        src={`https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(record!.text)}`}
        alt="QR Code"
        width={128}
        height={128}
      />
    </main>
  );
}
