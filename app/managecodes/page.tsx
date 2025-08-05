"use client";

import { useEffect, useState } from "react";
import QRCodeHistory from "@/components/QRCodeHistory";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import { Typography } from "@mui/material";

Amplify.configure(outputs);

export default function ManageCodes() {
  const [qrCodes, setQrCodes] = useState<Schema["QRCode"]["type"][]>([]);

  const fetchQRCodes = async () => {
    try {
      const client = generateClient<Schema>();
      const { data, errors } = await client.models.QRCode.list();
      if (data) setQrCodes(data);
      if (errors) console.error("GraphQL errors:", errors);
    } catch (err) {
      console.error("Failed to fetch QR codes:", err);
    }
  };

  useEffect(() => {
    fetchQRCodes();
  }, []);

  const handleDeleteQRCode = async (shortId: string) => {
    try {
      const client = generateClient<Schema>();
      await client.models.QRCode.delete({ shortId });
      setQrCodes((prev) => prev.filter((qr) => qr.shortId !== shortId));
    } catch (err) {
      console.error("Failed to delete QR code:", err);
    }
  };

  return (
    <main style={{ padding: 16 }}>
      <Typography variant="h4" gutterBottom>
        Manage QR Codes
      </Typography>

      <QRCodeHistory QRCodes={qrCodes} handleDelete={handleDeleteQRCode} />
    </main>
  );
}
