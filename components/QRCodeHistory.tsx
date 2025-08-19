"use client";

import * as React from "react";
import { DataGrid, GridColDef, GridRowModel, GridRowModesModel, GridRowModes, GridRowId } from "@mui/x-data-grid";
import { Button } from "@mui/material";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { useRouter } from "next/navigation";

type Props = {
  QRCodes: (Schema["QRCode"]["type"] | null | undefined)[]; // be honest about nulls
  handleDelete(shortId: string): void;
};

type QRCodeRow = {
  id: string;
  shortId: string;
  text: string;
  category: string;
  startDate: string;
  endDate: string;
  context: string;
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

export default function QRCodeHistory({ QRCodes, handleDelete }: Props) {
  const [rows, setRows] = React.useState<QRCodeRow[]>([]);
  const [rowModesModel, setRowModesModel] = React.useState<GridRowModesModel>({});
  const router = useRouter();

  React.useEffect(() => {
    const mapped: QRCodeRow[] = (QRCodes ?? [])
    .filter(notNull) // fixes “qr is possibly null/undefined”
    .map((qr) => ({
      id: qr.shortId,
      shortId: qr.shortId,
      text: qr.text,
      category: qr.category?? "",
      startDate: qr.startDate ?? "",
      endDate: qr.endDate ?? "",
      context: qr.context ?? "",
      qrImage: `${window.location.origin}/validate/${qr.shortId}`,
    }));
    setRows(mapped);
  }, [QRCodes]);

  const processRowUpdate = async (newRow: GridRowModel, oldRow: GridRowModel) => {
    // Normalize the edited row into our shape
    const updated: QRCodeRow = {
      id: String(newRow.id ?? oldRow.id),
      shortId: String(newRow.shortId ?? oldRow.shortId),
      text: String(newRow.text ?? oldRow.text ?? ""),
      category: String(newRow.category ?? oldRow.category ?? ""),
      startDate: String(newRow.startDate ?? oldRow.startDate ?? ""),
      endDate: String(newRow.endDate ?? oldRow.endDate ?? ""),
      context: String(newRow.context ?? oldRow.context ?? ""),
      qrImage: String(newRow.qrImage ?? oldRow.qrImage ?? ""),
    };

    // Basic validation
    if (!isHttpUrl(updated.text)) {
      return Promise.reject("URL must start with http or https");
    }
    if (!isAllowedCategory(updated.category)) {
      return Promise.reject(
        `Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}`
      );
    }

    // Coerce dates to ISO strings (empty string becomes undefined on update)
    const isoStart = toIsoOrEmpty(updated.startDate);
    const isoEnd = toIsoOrEmpty(updated.endDate);

    try {
      const client = generateClient<Schema>();

      // Ensure record exists
      const got = await client.models.QRCode.get({ shortId: updated.shortId });
      if (!got.data) throw new Error("Record not found");

      // Persist update (send only the fields your schema knows about)
      await client.models.QRCode.update({
        ...got.data,
        text: updated.text.trim(),
        category: updated.category, // required by schema
        startDate: isoStart || undefined,
        endDate: isoEnd || undefined,
        context: updated.context.trim() || undefined,
      });

      // Reflect in local state
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setRowModesModel((prev) => ({
        ...prev,
        [updated.id]: { mode: GridRowModes.View },
      }));
      return updated;
    } catch (err) {
      console.error("Failed to save:", err);
      return Promise.reject(
        err instanceof Error ? err.message : "Failed to save row"
      );
    }
  };

  const onSaveClick = (id: GridRowId) =>
    setRowModesModel((prev) => ({ ...prev, [id]: { mode: GridRowModes.View } }));

  const onCancelClick = (id: GridRowId) =>
    setRowModesModel((prev) => ({
      ...prev,
      [id]: { mode: GridRowModes.View, ignoreModifications: true },
    }));

  const onEditClick = (id: GridRowId) =>
    setRowModesModel((prev) => ({ ...prev, [id]: { mode: GridRowModes.Edit } }));

  const columns: GridColDef[] = [
    { field: "shortId",
      headerName: "ID",
      flex: 0.5, 
      editable: false },
    {
      field: "text",
      headerName: "URL",
      flex: 1.5,
      editable: true,
      preProcessEditCellProps: (params) => ({
        ...params.props,
        error: !(params.props.value && isHttpUrl(String(params.props.value))),
      }),
    },
    { field: "access",
      headerName: "Access",
      flex: 0.5,
      editable: false },
    {
      field: "category",
      headerName: "Category",
      flex: 0.5,
      editable: true,
      preProcessEditCellProps: (params) => {
        const v = String(params.props.value ?? "");
        return { ...params.props, error: !isAllowedCategory(v) };
      },
      // Optional: show only valid values in a little hint
      description: `Allowed: ${ALLOWED_CATEGORIES.join(", ")}`,
    },
    {
      field: "startDate",
      headerName: "Start Date",
      flex: 0.5,
      editable: true,
    },
    {
      field: "endDate",
      headerName: "Expiration Date",
      flex: 0.5,
      editable: true,
    },
    { field: "context", 
      headerName: "Community",
      flex: 0.5, 
      editable: true },
    {
      field: "actions",
      type: "actions",
      headerName: "Actions",
      flex: 1,
      getActions: ({ id }) => {
        const isEditing = rowModesModel[id]?.mode === GridRowModes.Edit;
        if (isEditing) {
          return [
            <Button key="save" onClick={() => onSaveClick(id)}>
              Save
            </Button>,
            <Button key="cancel" onClick={() => onCancelClick(id)}>
              Cancel
            </Button>,
          ];
        }
        return [
          <Button key="edit" onClick={() => onEditClick(id)}>
            Edit
          </Button>,
          <Button key="delete" onClick={() => handleDelete(String(id))}>
            Delete
          </Button>,
          <Button key="view" onClick={() => router.push(`/assets/${id}`)}>
            View Details
          </Button>,
        ];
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
      onProcessRowUpdateError={(err) =>
        console.error("Row update failed:", err)
      }
      disableRowSelectionOnClick
      density="comfortable"
      // Optional: small initial sort
      initialState={{
        sorting: { sortModel: [{ field: "shortId", sort: "desc" }] },
        pagination: { paginationModel: { pageSize: 10, page: 0 } },
      }}
      pageSizeOptions={[10, 25, 50]}
    />
  );
}