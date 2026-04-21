"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { TextField, Button, Box, Typography } from "@mui/material";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

export default function EditQRCodePage() {
  const { shortId } = useParams();
  const router = useRouter();
  const [form, setForm] = useState<Schema["QRCode"]["type"] | null>(null);

  useEffect(() => {
    const fetchQRCode = async () => {
      const client = generateClient<Schema>();
      const { data } = await client.models.QRCode.get({ shortId: shortId as string });
      if (data) setForm(data);
    };
    fetchQRCode();
  }, [shortId]);

  const handleChange = (field: keyof Schema["QRCode"]["type"], value: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSave = async () => {
    if (!form) return;
    const client = generateClient<Schema>();
    await client.models.QRCode.update(form);
    router.push("/manage"); // or wherever you want to redirect
  };

  if (!form) return <Typography>Loading...</Typography>;

  return (
    <Box sx={{ p: 4, maxWidth: 600, mx: "auto" }}>
      <Typography variant="h5" gutterBottom>Edit QR Code</Typography>
      <TextField
        fullWidth
        label="Destination URL"
        value={form.targetUrl}
        onChange={(e) => handleChange("targetUrl", e.target.value)}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        label="Start Date"
        value={form.startDate || ""}
        onChange={(e) => handleChange("startDate", e.target.value)}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        label="End Date"
        value={form.endDate || ""}
        onChange={(e) => handleChange("endDate", e.target.value)}
        sx={{ mb: 2 }}
      />
      <TextField
        fullWidth
        label="Context"
        value={form.context || ""}
        onChange={(e) => handleChange("context", e.target.value)}
        sx={{ mb: 2 }}
      />

      <Button variant="contained" onClick={handleSave}>
        Save
      </Button>
    </Box>
  );
}
