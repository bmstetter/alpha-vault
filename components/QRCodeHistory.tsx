"use client";

import * as React from "react";
import { DataGrid, GridColDef, GridRowModel, GridRowModesModel, GridRowModes } from "@mui/x-data-grid";
import { Button } from "@mui/material";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { useRouter } from "next/navigation";

type Props = {
  QRCodes: Schema["QRCode"]["type"][];
  handleDelete(shortId: string): void;
};

type QRCodeRow = {
  id: string;
  shortId: string;
  text: string;
  startDate: string;
  endDate: string;
  context: string;
  qrImage: string;
};

export default function QRCodeHistory({ QRCodes, handleDelete }: Props) {
  const [rows, setRows] = React.useState<QRCodeRow[]>([]);
  const [rowModesModel, setRowModesModel] = React.useState<GridRowModesModel>({});
  const router = useRouter();

  React.useEffect(() => {
    const mapped = QRCodes.map((qr) => ({
      id: qr.shortId,
      shortId: qr.shortId,
      text: qr.text,
      startDate: qr.startDate ?? "",
      endDate: qr.endDate ?? "",
      context: qr.context ?? "",
      qrImage: `${window.location.origin}/validate?id=${qr.shortId}`,
    }));
    setRows(mapped);
  }, [QRCodes]);

  const processRowUpdate = async (newRow: GridRowModel, oldRow: GridRowModel) => {
    const updated: QRCodeRow = {
      id: String(newRow.id),
      shortId: String(newRow.shortId),
      text: String(newRow.text),
      startDate: String(newRow.startDate),
      endDate: String(newRow.endDate),
      context: String(newRow.context),
      qrImage: String(newRow.qrImage),
    };

    // Optional: validation identical to GenerateNew
    if (!updated.text.startsWith("http")) {
      return Promise.reject("URL must start with http");
    }

    try {
      const client = generateClient<Schema>();
      const { data } = await client.models.QRCode.get({ shortId: updated.shortId });
      if (!data) throw new Error("Record not found");
      await client.models.QRCode.update({
        ...data,
        text: updated.text.trim(),
        startDate: updated.startDate || undefined,
        endDate: updated.endDate || undefined,
        context: updated.context.trim() || undefined,
      });
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setRowModesModel((prev) => ({
        ...prev,
        [updated.id]: { mode: GridRowModes.View },
      }));
      return updated;
    } catch (err) {
      console.error("Failed to save:", err);
      return Promise.reject(err);
    }
  };

  const columns: GridColDef[] = [
    { field: "shortId", headerName: "ID", flex: 1 },
    {
      field: "text",
      headerName: "URL",
      flex: 2,
      editable: true,
      preProcessEditCellProps: (params) => ({
        ...params.props,
        error: !(params.props.value && params.props.value.startsWith("http")),
      }),
    },
    { field: "startDate", headerName: "Start Date", flex: 1, editable: true },
    { field: "endDate", headerName: "Expiration Date", flex: 1, editable: true },
    { field: "context", headerName: "Community", flex: 1, editable: true },
    {
      field: "actions",
      type: "actions",
      headerName: "Actions",
      flex: 1,
      getActions: ({ id }) => {
        const isEditing = rowModesModel[id]?.mode === GridRowModes.Edit;
        if (isEditing) {
          return [
            <Button key="save" onClick={() => setRowModesModel(prev => ({ ...prev, [id]: { mode: GridRowModes.View } }))}>
              Save
            </Button>,
            <Button key="cancel" onClick={() => setRowModesModel(prev => ({ ...prev, [id]: { mode: GridRowModes.View, ignoreModifications: true } }))}>
              Cancel
            </Button>,
          ];
        }
        return [
          <Button key="edit" onClick={() => setRowModesModel(prev => ({ ...prev, [id]: { mode: GridRowModes.Edit } }))}>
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
      onProcessRowUpdateError={(err) => console.error("Row update failed:", err)}
      disableRowSelectionOnClick
    />
  );
}
