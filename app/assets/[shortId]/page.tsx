"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { Box, Typography, Stack, Button, Chip, Snackbar, Alert } from "@mui/material";
import QRCode from "qrcode";
import Image from "next/image";

const client = generateClient<Schema>();

export default function AssetPage() {
  const { shortId } = useParams() as { shortId: string };
  const router = useRouter();

  const [record, setRecord] = React.useState<Schema["QRCode"]["type"] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [snack, setSnack] = React.useState<{
    open: boolean;
    message: string;
    severity: "success" | "error" | "info";
  }>({ open: false, message: "", severity: "info" });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await client.models.QRCode.get(
          { shortId },
          { authMode: "userPool" } // keep if your Data is private
        );
        if (!cancelled) setRecord(res.data ?? null);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Failed to load asset");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [shortId]);

  // Build & render the validator QR once we have the record
  React.useEffect(() => {
    if (!record) return;
    let cancelled = false;

    const validatorPath = `/validate/${record.shortId}`;
    const validatorUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${validatorPath}`
        : validatorPath;

    (async () => {
      try {
        const dataUrl = await QRCode.toDataURL(validatorUrl, {
          errorCorrectionLevel: "H",
          width: 192,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
        });
        if (!cancelled) setQrDataUrl(dataUrl);
      } catch {
        if (!cancelled) setQrDataUrl(null);
      }
    })();

    return () => { cancelled = true; };
  }, [record?.shortId]);

  if (loading) return <main style={{ padding: 32 }}>Loading…</main>;
  if (error || !record) {
    return (
      <main style={{ padding: 32 }}>
        <Typography color="error">
          <strong>Error:</strong> {error ?? "Asset not found"}
        </Typography>
        <Button sx={{ mt: 2 }} variant="outlined" onClick={() => router.back()}>
          Go Back
        </Button>
      </main>
    );
  }

  // Compute status chip
  const startMs = Date.parse(String(record.startDate));
  const endMs = Date.parse(String(record.endDate));
  const now = Date.now();

  let status: "not-started" | "active" | "expired" | "invalid" = "invalid";
  if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
    if (now < startMs) status = "not-started";
    else if (now > endMs) status = "expired";
    else status = "active";
  }

  const validatorPath = `/validate/${record.shortId}`;
  const validatorUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${validatorPath}`
      : validatorPath;
  
  const handleCopyQRCode = async () => {
    if (!qrDataUrl) {
      setSnack({ open: true, message: "No QR code to copy.", severity: "info" });
      return;
    }
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      const ClipboardItemCtor = (window as any).ClipboardItem;
      if (navigator.clipboard && ClipboardItemCtor) {
        const item = new ClipboardItemCtor({ [blob.type]: blob });
        await (navigator.clipboard as any).write([item]);
        setSnack({ open: true, message: "QR code copied to clipboard.", severity: "success" });
      } else {
        await navigator.clipboard.writeText(validatorUrl);
        setSnack({
          open: true,
          message: "Copied validated link (image copy unsupported).",
          severity: "info",
        });
      }
    } catch (e) {
      console.error(e);
      setSnack({ open: true, message: "Failed to copy.", severity: "error" });
    }
  };

  const handleDownloadClick = () => {
    if (!qrDataUrl) {
      setSnack({ open: true, message: "No QR code to download.", severity: "info" });
      return;
    }
    try {
      const a = document.createElement("a");
      a.href = qrDataUrl;
      a.download = `qr-${record.shortId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setSnack({ open: true, message: "Download started.", severity: "success" });
    } catch {
      setSnack({ open: true, message: "Failed to start download.", severity: "error" });
    }
  };

  return (
    <main style={{ padding: 32 }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography variant="h5">QR Code Asset</Typography>
          <Chip
            size="small"
            label={
              status === "active"
                ? "Active"
                : status === "not-started"
                ? "Not started"
                : status === "expired"
                ? "Expired"
                : "No Dates Provided"
            }
            color={status === "active" ? "success" : status === "expired" ? "warning" : "default"}
          />
        </Stack>

        <Box>
          <Typography><strong>{record.access}</strong> </Typography>
          <Typography><strong>ID:</strong> {record.shortId}</Typography>
          <Typography sx={{ wordBreak: "break-word" }}>
            <strong>Destination URL:</strong> {record.text}
          </Typography>
          <Typography><strong>Category:</strong> {record.category}</Typography>
          <Typography>
            <strong>Start:</strong>{" "}
            {record.startDate ? new Date(record.startDate).toLocaleString() : "—"}
          </Typography>
          <Typography>
            <strong>End:</strong>{" "}
            {record.endDate ? new Date(record.endDate).toLocaleString() : "—"}
          </Typography>
          <Typography><strong>Community:</strong> {record.context ?? "—"}</Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems="center"
          justifyContent="flex-start"
        >
          <Box
            onClick={() => router.push(validatorPath)}
            sx={{
              p: 2,
              border: "1px solid #ddd",
              borderRadius: 2,
              cursor: "pointer",
              "&:hover": { boxShadow: 3 },
              textAlign: "center",
            }}
            aria-label="Scan this QR to open the validated link"
            role="button"
          >
            {qrDataUrl ? (
              <Image
                src={qrDataUrl}
                alt="Validated link QR code"
                width={192}
                height={192}
                priority
              />
            ) : (
              <Typography>Generating QR…</Typography>
            )}
            <Typography variant="caption" sx={{ display: "block", mt: 1 }}>
              Scan to Open (Validated)
            </Typography>
            </Box>
          </Stack>
          <Stack
            spacing={1}
            sx={{
              // full width on phones; match QR box width on sm+ screens
              width: { xs: "100%", sm: 224 },   // 192 QR + 32 padding
              alignSelf: { xs: "stretch", sm: "flex-start" },
            }}
                >
        <Button variant="outlined" onClick={handleCopyQRCode} fullWidth>
          Copy QR Code
        </Button>
        <Button variant="outlined" onClick={handleDownloadClick} fullWidth>
          Download QR Code
        </Button>
        <Button
        variant= "outlined" onClick = {() => window.open(`/print/${record.shortId}`, 
          "_blank")}
          fullWidth
          >
            Open Printable Page
          </Button>         
        <Button
        variant="outlined"
        onClick={() => window.open(`/print/${record.shortId}/custom`, "_blank")}
        fullWidth
        >
         Open Customizable Page
          </Button>
          </Stack>
            <Snackbar
          open={snack.open}
          autoHideDuration={3000}
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Alert
            onClose={() => setSnack((s) => ({ ...s, open: false }))}
            severity={snack.severity}
            sx={{ width: "100%" }}
          >
            {snack.message}
          </Alert>
        </Snackbar>
      </Stack>
    </main>
  );
}
