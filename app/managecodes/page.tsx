"use client";

import * as React from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import QRCodeHistory from "@/components/QRCodeHistory";
import { Box, Stack, TextField, Button, InputAdornment,IconButton, Typography, CircularProgress } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import FullSize from "@/components/FullSize"
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

type QR = Schema["QRCode"]["type"];
const notNull = <T,>(x: T | null | undefined): x is T => x != null;

const localDateLower = (raw: string | null | undefined) => {
  if (!raw) return "";
  try {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? "" : d.toLocaleDateString().toLowerCase();
  } catch {
    return "";
  }
};

export default function ManageCodesPage() {
  // keep client stable so effects don’t re-run
  const client = React.useMemo(() => generateClient<Schema>(), []);

  const [allQrs, setAllQrs] = React.useState<QR[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await client.models.QRCode.list();
        if (!cancelled) setAllQrs((res.data ?? []).filter(notNull));
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load QR codes");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  // Filter by shortId, category, community(context), URL(text), startDate, endDate
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allQrs;

    return allQrs.filter((item) => {
      const shortId = (item.shortId ?? "").toLowerCase();
      const category = (item.category ?? "").toLowerCase();
      const context = (item.context ?? "").toLowerCase(); // community
      const urlText = (item.text ?? "").toLowerCase();

      const startRaw = item.startDate ?? "";
      const endRaw = item.endDate ?? "";

      const startIso = startRaw.toLowerCase();
      const endIso = endRaw.toLowerCase();

      const startLocal = localDateLower(startRaw);
      const endLocal = localDateLower(endRaw);

      return (
        shortId.includes(q) ||
        category.includes(q) ||
        context.includes(q) ||
        urlText.includes(q) ||
        startIso.includes(q) ||
        startLocal.includes(q) ||
        endIso.includes(q) ||
        endLocal.includes(q)
      );
    });
  }, [allQrs, query]);

  const handleDelete = async (shortId: string) => {
    try {
      const existing = await client.models.QRCode.get({ shortId });
      if (existing.data) {
        await client.models.QRCode.delete({ shortId });
      }
      setAllQrs((prev) => prev.filter((x) => x.shortId !== shortId));
    } catch (e: any) {
      console.error("Delete failed:", e);
      setError(e?.message || "Delete failed");
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        px: { xs: 1, sm: 2, md: 3 },
        py: 2,
      }}
    >
      <Stack spacing={2}>
        {/* Responsive, full-width search */}
        {/* <FullSize sx={{ px: { xs: 1, sm: 2, md: 3 }, py: 2 }}> */}
        <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            Manage QR Codes
          </Typography>

          <Button
            component={Link}
            href="/generatenew"
            variant="contained"
            size="small"
            startIcon={<FontAwesomeIcon icon={faPlus} />}
            sx={{ textTransform: "none" }}
          >
            New
          </Button>
        </Stack>
        <TextField
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ID, Category, Community, URL, Start or Expiration Date…"
          size="small"
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="clear search"
                  onClick={() => setQuery("")}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
        />
        {/* </FullSize> */}
        {error && (
          <Typography color="error" variant="body2">
            {error}
          </Typography>
        )}

        {/* Grid wrapper spans full width; overlay spinner prevents layout shifts */}
        <Box sx={{ position: "relative", width: "100%", overflowX: "auto" }}>
          <QRCodeHistory QRCodes={filtered} handleDelete={handleDelete} />
          {loading && (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "rgba(255,255,255,0.6)",
              }}
            >
              <CircularProgress size={24} />
            </Box>

          )}
        </Box>
      </Stack>
    </Box>
  );
}
