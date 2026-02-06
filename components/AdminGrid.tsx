"use client";

import * as React from "react";
import {
  DataGrid, GridColDef, GridRowModel,
  GridRowModesModel, GridRowModes, GridRowId
} from "@mui/x-data-grid";
import { Box, Button, Stack } from "@mui/material";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { useRouter } from "next/navigation";

type Props = {
  QRCodes: (Schema["QRCode"]["type"] | null | undefined)[];
  handleExpire?: (shortId: string, newEndDateIso: string) => void;
};

type QRCodeRow = {
  id: string;
  shortId: string;
  text: string;
  category: string;
  startDate: string;
  endDate: string;
  context: string;
  access: string;        
  owner: string; 
  ownerUsername?: string;
  createdAt?: string;        
  qrImage: string;
};

const ALLOWED_CATEGORIES = ["Asset", "Form", "Campaign", "Feedback"] as const;
const isAllowedCategory = (v: string) =>
  ALLOWED_CATEGORIES.includes(v as (typeof ALLOWED_CATEGORIES)[number]);

const notNull = <T,>(x: T | null | undefined): x is T => x != null;
const isHttpUrl = (s: string) => /^https?:\/\//i.test(s);

const toIsoOrEmpty = (s: string) => {
  if (!s) return "";
  try {
    const d = new Date(s);
    return isNaN(d.getTime()) ? "" : d.toISOString();
  } catch {
    return "";
  }
};

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
function computeStatus(row: { startDate?: string | null; endDate?: string | null }) {
  const hasStart = !!row.startDate;
  const hasEnd = !!row.endDate;

  const startMs = hasStart ? Date.parse(row.startDate!) : null;
  const endMs = hasEnd ? Date.parse(row.endDate!) : null;

  const now = Date.now();

  // Case 1: No dates at all
  if (!hasStart && !hasEnd) return "Undated";

  // Case 2: Invalid date format
  if ((hasStart && Number.isNaN(startMs!)) || (hasEnd && Number.isNaN(endMs!))) {
    return "Invalid";
  }

  // Case 3: Only end date
  if (!hasStart && endMs !== null) {
    return now > endMs
      ? (now - endMs > THIRTY_DAYS_MS ? "Archived" : "Expired")
      : "Active";
  }

  // Case 4: Only start date
  if (startMs !== null && !hasEnd) {
    return now < startMs ? "Scheduled" : "Active";
  }

  // Case 5: Both dates
  if (startMs !== null && endMs !== null) {
    if (now < startMs) return "Scheduled";
    if (now > endMs) return (now - endMs > THIRTY_DAYS_MS ? "Archived" : "Expired");
    return "Active";
  }

  // Fallback
  return "Invalid";
}

export default function AdminGrid({ QRCodes, handleExpire }: Props) {
  const [rows, setRows] = React.useState<QRCodeRow[]>([]);
  const [rowModesModel, setRowModesModel] = React.useState<GridRowModesModel>({});
  const router = useRouter();

  React.useEffect(() => {
    const mapped: QRCodeRow[] = (QRCodes ?? [])
      .filter(notNull)
      .map((qr) => ({
        id: qr.shortId,
        shortId: qr.shortId,
        text: qr.text,
        category: qr.category ?? "",
        startDate: qr.startDate ?? "",
        endDate: qr.endDate ?? "",
        context: qr.context ?? "",
        access: (qr as any).access ?? "",        
        owner: (qr as any).owner ?? "—",   
        ownerUsername: (qr as any).ownerUsername ?? "",  
        createdAt: (qr as any).createdAt ?? "",    
        qrImage:
          typeof window !== "undefined"
            ? `${window.location.origin}/validate/${qr.shortId}`
            : `/validate/${qr.shortId}`,
      }));
    setRows(mapped);
  }, [QRCodes]);

  const processRowUpdate = async (newRow: GridRowModel, oldRow: GridRowModel) => {
    const updated: QRCodeRow = {
      id: String(newRow.id ?? oldRow.id),
      shortId: String(newRow.shortId ?? oldRow.shortId),
      text: String(newRow.text ?? oldRow.text ?? ""),
      category: String(newRow.category ?? oldRow.category ?? ""),
      startDate: String(newRow.startDate ?? oldRow.startDate ?? ""),
      endDate: String(newRow.endDate ?? oldRow.endDate ?? ""),
      context: String(newRow.context ?? oldRow.context ?? ""),
      access: String(newRow.access ?? oldRow.access ?? ""),   // keep in local state
      owner: String(newRow.owner ?? oldRow.owner ?? "—"),     // keep in local state
      qrImage: String(newRow.qrImage ?? oldRow.qrImage ?? ""),
    };

    if (!isHttpUrl(updated.text)) {
      return Promise.reject("URL must start with http or https");
    }
    if (!isAllowedCategory(updated.category)) {
      return Promise.reject(`Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`);
    }

    const isoStart = toIsoOrEmpty(updated.startDate);
    const isoEnd = toIsoOrEmpty(updated.endDate);

    try {
      const client = generateClient<Schema>();
      const got = await client.models.QRCode.get({ shortId: updated.shortId }, { authMode: "userPool" });
      if (!got.data) throw new Error("Record not found");

      await client.models.QRCode.update(
        {
          ...got.data,
          text: updated.text.trim(),
          category: updated.category,
          startDate: isoStart || undefined,
          endDate: isoEnd || undefined,
          context: updated.context.trim() || undefined,
          // we’re not editing access/owner here; add them if you want Admins to edit those.
        },
        { authMode: "userPool" }
      );

      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setRowModesModel((prev) => ({ ...prev, [updated.id]: { mode: GridRowModes.View } }));
      return updated;
    } catch (err) {
      console.error("Failed to save:", err);
      return Promise.reject(err instanceof Error ? err.message : "Failed to save row");
    }
  };

  const onExpireClick = async (shortId: string) => {
    try {
      const client = generateClient<Schema>();
      const got = await client.models.QRCode.get({ shortId }, { authMode: "userPool" });
      if (!got.data) throw new Error("Record not found");
      const newEnd = new Date().toISOString();

      await client.models.QRCode.update({ ...got.data, endDate: newEnd }, { authMode: "userPool" });

      setRows((prev) => prev.map((r) => (r.id === shortId ? { ...r, endDate: newEnd } : r)));
      handleExpire?.(shortId, newEnd);
    } catch (e) {
      console.error("Expire failed:", e);
    }
  };

  const onArchiveClick = async (shortId: string) => {
    try {
      const client = generateClient<Schema>();
      const got = await client.models.QRCode.get({ shortId }, { authMode: "userPool" });
      if (!got.data) throw new Error("Record not found");

      const archivedEnd = new Date(Date.now() - THIRTY_DAYS_MS - 1000).toISOString();

      await client.models.QRCode.update({ ...got.data, endDate: archivedEnd }, { authMode: "userPool" });

      setRows((prev) => prev.map((r) => (r.id === shortId ? { ...r, endDate: archivedEnd } : r)));
    } catch (e) {
      console.error("Archive failed:", e);
    }
  };

  const onSaveClick = (id: GridRowId) =>
    setRowModesModel((prev) => ({ ...prev, [id]: { mode: GridRowModes.View } }));
  const onCancelClick = (id: GridRowId) =>
    setRowModesModel((prev) => ({ ...prev, [id]: { mode: GridRowModes.View, ignoreModifications: true } }));

  const columns: GridColDef<QRCodeRow>[] = [
    { field: "shortId", headerName: "ID", flex: 0.5, editable: false },
    {
      field: "text",
      headerName: "URL",
      flex: 1.25,
      editable: true,
      preProcessEditCellProps: (params) => ({
        ...params.props,
        error: !(params.props.value && isHttpUrl(String(params.props.value))),
      }),
    },
    {
      field: "access",
      headerName: "Access",
      flex: 0.5,
      sortable: false,
      filterable: false,
      valueGetter: (_v, row) => (row as any).access || "—",
    },
    {
      field: "category",
      headerName: "Category",
      flex: 0.5,
      editable: true,
      preProcessEditCellProps: (params) => {
        const v = String(params.props.value ?? "");
        return { ...params.props, error: !isAllowedCategory(v) };
      },
      description: `Allowed: ${ALLOWED_CATEGORIES.join(", ")}`,
    },
    {
      field: "status",
      headerName: "Status",
      flex: 0.5,
      valueGetter: (_v, row) => computeStatus(row as any),
      sortComparator: (a, b) => String(a).localeCompare(String(b)),
    },
    { field: "context", headerName: "Community", flex: 0.5, editable: true },

  
    {
      field: "ownerUsername",
      headerName: "Created By",
      flex: 0.6,
      editable: false,
      valueGetter: (_v, row) => (row as any).ownerUsername || (row as any).owner || "—",
    },

{
    field: "ownerUsername",
    headerName: "Created By",
    flex: 0.6,
    editable: false,
    valueGetter: (_v, row) => (row as any).ownerUsername || (row as any).owner || "—",
  },

  // Created On (robust)
  {
    field: "createdAt",
    headerName: "Created On",
    flex: 0.7,
    editable: false,
    
    valueGetter: (_v, row) => (row as any).createdAt || "",
    
    renderCell: (params) =>
      params.value ? new Date(String(params.value)).toLocaleString() : "—",
    sortComparator: (a, b) =>
      Date.parse(String(a || 0)) - Date.parse(String(b || 0)),
  },

    {
      field: "actions",
      headerName: "Actions",
      flex: 1.25,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      renderCell: (params) => {
        const id = String(params.row.shortId);
        return (
          <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
            <Stack direction="row" spacing={1}>
              <Button size="small" onClick={() => onExpireClick(id)} sx={{ py: 0.25 }}>
                Expire
              </Button>
              <Button size="small" onClick={() => onArchiveClick(id)} sx={{ py: 0.25 }}>
                Archive
              </Button>
              <Button size="small" onClick={() => router.push(`/assets/${id}`)} sx={{ py: 0.25 }}>
                View Details
              </Button>
            </Stack>
          </Box>
        );
      },
    },
  ];

  return (
    <DataGrid
      rows={rows}
      columns={columns}
      editMode="row"
      rowModesModel={rowModesModel}
      onRowModesModelChange={setRowModesModel}
      processRowUpdate={processRowUpdate}
      onProcessRowUpdateError={(err) => console.error("Row update failed:", err)}
      disableRowSelectionOnClick
      density="comfortable"
      initialState={{
        sorting: { sortModel: [{ field: "shortId", sort: "desc" }] },
        pagination: { paginationModel: { pageSize: 10, page: 0 } },
      }}
      pageSizeOptions={[10, 25, 50]}
      sx={{
        "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" },
      }}
    />
  );
}
