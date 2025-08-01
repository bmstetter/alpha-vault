"use client";

import * as React from "react";
import {DataGrid, GridColDef, GridPaginationModel} from "@mui/x-data-grid";
import {Box, IconButton, TextField, Tooltip} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import ImageIcon from "@mui/icons-material/Image";
import type { Schema } from "@/amplify/data/resource";

type Props = {
  QRCodes: Schema["QRCode"]["type"][];
  handleDelete(shortId: string): void;
};

type QRCodeRow = {
  shortId: string;
  text: string;
  startDate: string;
  endDate: string;
  useCase: string;
  qrImage: string;
};

export default function QRCodeHistory({ QRCodes, handleDelete }: Props) {
  const [search, setSearch] = React.useState("");
  const [paginationModel, setPaginationModel] = React.useState<GridPaginationModel>({
    page: 0,
    pageSize: 5,
  });

  const [rows, setRows] = React.useState<QRCodeRow[]>([]);

  React.useEffect(() => {
   
  const mappedRows = QRCodes
    .filter(qr => qr.shortId) // only include valid entries
    .map(qr => ({
      shortId: qr.shortId,
      text: qr.text,
      startDate: qr.startDate ? new Date(qr.startDate).toLocaleDateString() : "—",
      endDate: qr.endDate ? new Date(qr.endDate).toLocaleDateString() : "—",
      useCase: qr.useCase || "—",
      qrImage: qr.text,
    }));

    setRows(mappedRows);
  }, [QRCodes]);

  const handleDeleteClick = (shortId: string | number) => {
    if (typeof shortId === "string") {
      handleDelete(shortId);
      setRows((prev) => prev.filter((row) => row.shortId !== shortId));
    }
  };

  const handleEdit = (shortId: string | number) => {
    alert(`Edit QR Code with shortId: ${shortId}`);
  };

  const handlePreview = (text: string) => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(
      text
    )}`;
    window.open(qrUrl, "_blank");
  };

  const columns: GridColDef[] = [
    { field: "shortId", headerName: "ID", flex: 1},
    { field: "text", headerName: "URL", flex: 2 },
    { field: "startDate", headerName: "Start Date", flex: 1 },
    { field: "endDate", headerName: "Expiration Date", flex: 1 },
    { field: "actions",
      headerName: "Actions",
      sortable: false,
      flex: 1,
      renderCell: (params) => (
        <>
          <Tooltip title="Preview QR">
            <IconButton onClick={() => handlePreview(params.row.qrImage)}>
              <ImageIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit">
            <IconButton onClick={() => handleEdit(params.row.shortId)}>
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton onClick={() => handleDeleteClick(params.row.shortId)}>
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </>
      ),
    },
  ];

  const filteredRows = rows.filter((row) =>
    row.text.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Box sx={{ height: 500, width: "100%" }}>
      <TextField
        label="Search QR Code"
        variant="outlined"
        size="small"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2 }}
        fullWidth
      />
      <DataGrid
        rows={filteredRows.map((row) => ({ ...row, id: row.shortId }))}
        columns={columns}
        pagination
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        pageSizeOptions={[5, 10, 25]}
        disableRowSelectionOnClick
      />
      {/* <ul className="qr-history">
      {QRCodes.map((qr) => (
        <li key={qr.id} className="qr-card">
          <strong>{qr.text}</strong>
          {qr.startDate && <p>Start: {new Date(qr.startDate).toLocaleDateString()}</p>}
          {qr.endDate && <p>Expires: {new Date(qr.endDate).toLocaleDateString()}</p>}
          {qr.useCase && <p>Use Case: {qr.useCase}</p>}
          <button onClick={() => handleDelete(qr.id)}>Delete</button>
        </li>
      ))}
    </ul> */}
    </Box>
    
  );
}