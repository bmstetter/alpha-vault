"use client";

import * as React from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import UserGrid from "@/components/UserGrid";
import AdminGrid from "@/components/AdminGrid";
import {
  Box, Stack, TextField, Button, InputAdornment, IconButton,
  Typography, CircularProgress, ToggleButtonGroup, ToggleButton
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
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

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const computeStatus = (item: QR) => {
  if (item.status === 'inactive') return 'Inactive' as const;
  const now = Date.now();
  const startMs = Date.parse(String(item.startDate ?? ""));
  const endMs = Date.parse(String(item.endDate ?? ""));

  if((item.startDate && Number.isNaN(startMs!)) || (item.endDate && Number.isNaN(endMs!))){
    return "Invalid" as const;
  }

 if (!startMs && !endMs) return "Undated" as const;

 if(!startMs && endMs){
  return now > endMs ? (now - endMs > THIRTY_DAYS_MS ? "Archived" : "Expired")
    : "Active";
 }
 if(startMs && !endMs){
  return now < startMs ? "Scheduled" : "Active";
 }
 if(startMs && endMs){
  if (now < startMs) return "Scheduled";
  if (now > endMs) return (now - endMs > THIRTY_DAYS_MS ? "Archived" : "Expired");
  return "Active";
 }
  return "Invalid" as const;
};

export default function ManageCodesPage() {
  const client = React.useMemo(() => generateClient<Schema>(), []);

  const [allQrs, setAllQrs] = React.useState<QR[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  // Single source of truth for the status toggle
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "inactive">("all");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        // If your Data is private, you may need authMode: "userPool"
        const res = await client.models.QRCode.list({ authMode: "userPool" } as any);
        if (!cancelled) setAllQrs((res.data ?? []).filter(notNull));
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load QR codes");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [client]);

  // Search + status filter combined
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();

    const searched = !q
      ? allQrs
      : allQrs.filter((item) => {
          const shortId = (item.shortId ?? "").toLowerCase();
          const category = (item.category ?? "").toLowerCase();
          const context = (item.context ?? "").toLowerCase();
          const urlText = (item.targetUrl ?? "").toLowerCase();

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

    if (statusFilter === "all") return searched;
    
if (statusFilter === "active") {
    return searched.filter((i) => {
      const status = computeStatus(i);
      return status === "Active" || status === "Undated"; 
    });
  }

    // "inactive": Scheduled, Expired, Archived, Invalid
    
return searched.filter((i) => {
    const status = computeStatus(i);
    return status !== "Active" && status !== "Undated";
  });
}, [allQrs, query, statusFilter]);


  const handleExpire = async (shortId: string, newEndIso?: string) => {
    try {
      const endDate = newEndIso ?? new Date().toISOString();
      const existing = await client.models.QRCode.get({ shortId }, { authMode: "userPool" } as any);
      if (existing.data) {
        await client.models.QRCode.update({ ...existing.data, endDate }, { authMode: "userPool" } as any);
      }
      setAllQrs((prev) => prev.map((q) => (q?.shortId === shortId ? { ...q, endDate } : q)));
    } catch (e: any) {
      console.error("Expire (parent) failed:", e);
      setError(e?.message || "Expire failed");
    }
  };
  const tbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [tbMinWidth, setTbMinWidth] = React.useState<number | undefined>();

  React.useEffect(() => {
    const measure = () => {
      const widths = tbRefs.current.map((el) => el?.offsetWidth ?? 0);
      const max = widths.length ? Math.max(...widths) : 0;
      if (max && max !== tbMinWidth) setTbMinWidth(max);
    };

    measure(); // initial
    const ro = new ResizeObserver(measure);
    tbRefs.current.forEach((el) => el && ro.observe(el));
    window.addEventListener("resize", measure);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tbMinWidth]);

  
const enriched = filtered.map((qr) => ({
  ...qr,
  status: computeStatus(qr),
}));


  return (
    
    <Box sx={{ width: "100%", px: { xs: 1, sm: 2, md: 3 }, py: 2 }}>
      <Stack spacing={2}>
        {/* Title + New */}
        <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            Manage QR Codes
          </Typography>
          <Button
            component={Link}
            href="/generatenew"
            variant="contained"
            size="large"
            startIcon={<FontAwesomeIcon icon={faPlus} />}
            sx={{ textTransform: "none" }}
          >
            New
          </Button>
        </Stack>

        {/* Search + two-state status filter */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          alignItems={{ xs: "stretch", sm: "center" }}
        >
          <TextField
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, Category, Community, URL, Start or Expiration Date…"
            size="small"
            fullWidth
            sx={{ flexGrow: 1, minWidth: { sm: 280, md: 420 } }}
            slotProps={{
              input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="clear search" onClick={() => setQuery("")}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
                inputProps: { "aria-label": "search" },
              },
            }}
          />

          <ToggleButtonGroup
            size="small"
            exclusive
            value={statusFilter}
            onChange={(_, v) => setStatusFilter((v ?? "all") as "all" | "active" | "inactive")}
            sx={{ flexShrink: 0, flexWrap: "nowrap", ml: { sm: 1 } }}
          >
            {/* <ToggleButton
              value="all"
              size="small"
              ref={(el) => { tbRefs.current[0] = el; }}     // <-- return void
              sx={{ minWidth: tbMinWidth, whiteSpace: "nowrap", px: 2 }}
            >
              ALL
            </ToggleButton> */}

            <ToggleButton
              value="active"
              size="small"
              ref={(el) => { tbRefs.current[1] = el; }}     // <-- return void
              sx={{ minWidth: tbMinWidth, whiteSpace: "nowrap", px: 2 }}
            >
              ACTIVE
            </ToggleButton>

            <ToggleButton
              value="inactive"
              size="small"
              ref={(el) => { tbRefs.current[2] = el; }}     // <-- return void
              sx={{ minWidth: tbMinWidth, whiteSpace: "nowrap", px: 2 }}
            >
              INACTIVE
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        {error && <Typography color="error" variant="body2">{error}</Typography>}

        {/* Grid */}
        <Box sx={{ position: "relative", width: "100%", overflowX: "auto" }}>
          <AdminGrid QRCodes={enriched} handleExpire={handleExpire} />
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
