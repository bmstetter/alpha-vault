"use client";

import * as React from "react";
import {
  DataGrid, GridColDef, GridRowModel,
  GridRowModesModel,  GridRowModes, GridRowId
} from "@mui/x-data-grid";
import { Box, Button, Stack } from "@mui/material";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { useRouter } from "next/navigation";

type Props = {
  QRCodes: (Schema["QRCode"]["type"] | null | undefined)[];
  /** Optional: let parent react to an expire (not required) */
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
  const startMs = Date.parse(String(row.startDate ?? ""));
  const endMs = Date.parse(String(row.endDate ?? ""));
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return "Invalid";
  const now = Date.now();
  if (now < startMs) return "Scheduled";
  if (now > endMs) return now - endMs > THIRTY_DAYS_MS ? "Archived" : "Expired";
  return "Active";
}

export default function UserGrid({ QRCodes, handleExpire }: Props) {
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
        access: qr.access ?? "—",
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
      access: String(newRow.context ?? oldRow.context ?? "—"),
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

  /** Expire = set endDate to now (ISO) */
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

  /** Archive = set endDate to >30 days in the past so it shows as Archived */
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

  const columns: GridColDef[] = [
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
      valueFormatter: ({ value }) => (value ? String(value) : "—"),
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
      valueGetter: (_value: unknown, row: any) => computeStatus(row),
      sortComparator: (a, b) => String(a).localeCompare(String(b)),
    },
    {
      field: "context",
      headerName: "Community",
      flex: 0.5,
      editable: true,
    },
    // custom renderCell so clicks always fire
    {
      field: "actions",
      headerName: "Actions",
      flex: 1.25,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      cellClassName: "actionsCell", // <-- add this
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
        "& .MuiDataGrid-cell": {
          display: "flex",
          alignItems: "center",
        },
        "& .actionsCell .MuiDataGrid-cellContent": {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      }}
    />
  );
}
