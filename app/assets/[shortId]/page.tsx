
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import type { Schema } from "@/amplify/data/resource";

Amplify.configure(outputs);

export default function AssetPage() {
  const { shortId } = useParams();
  const router = useRouter();
  const [data, setData] = useState<Schema["QRCode"]["type"] | null>(null);

  useEffect(() => {
    const fetchQRCode = async () => {
      if (!shortId) return;

      try {
        const client = generateClient<Schema>();
        const { data } = await client.models.QRCode.get({ shortId: shortId as string });

        if (!data) {
          router.push("/not-found");
          return;
        }

        setData(data);
      } catch (error) {
        console.error("Error fetching QR code:", error);
        router.push("/error");
      }
    };

    fetchQRCode();
  }, [shortId, router]);

  if (!data) {
    return <p>Loading QR Code Asset...</p>;
  }

  const qrUrl = `${window.location.origin}/validate/${data.shortId}`;

  return (
    <main style={{ padding: 32 }}>
      <h1>QR Code Asset</h1>
      <p><strong>ID:</strong> {data.shortId}</p>
      <p><strong>URL:</strong> {data.text}</p>
      <p><strong>Category:</strong> {data.category}</p>
      <p><strong>Start Date:</strong> {data.startDate}</p>
      <p><strong>End Date:</strong> {data.endDate}</p>
      <p><strong>Community:</strong> {data.context}</p>

      <img
        src={`https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(qrUrl)}`}
        alt="QR Code"
        width={128}
        height={128}
      />
    </main>
  );
}
