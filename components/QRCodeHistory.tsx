"use client";

import * as React from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import {Box, IconButton, TextField, Tooltip,} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import ImageIcon from "@mui/icons-material/Image";
import type { Schema } from "@/amplify/data/resource";

type Props = {
  QRCodes: Schema["QRCode"]["type"][];
  handleDelete: (id: string) => void;
};

export default function QRCodeHistory({ QRCodes, handleDelete }: Props) {
  const [search, setSearch] = React.useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    page: 0,
    pageSize: 5,
  });
  const [rows, setRows] = React.useState(() =>
    QRCodes.map((qr, index) => ({
      id: qr.id ?? index,
      text: qr.text,
      startDate: qr.startDate
        ? new Date(qr.startDate).toLocaleDateString()
        : "—",
      endDate: qr.endDate
        ? new Date(qr.endDate).toLocaleDateString()
        : "—",
      useCase: qr.useCase || "—",
      qrImage: qr.text, // you’ll generate the QR preview from this later
    }))
  );

  const handleDelete = (id: string | number) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleEdit = (id: string | number) => {
    alert(`Edit QR Code with ID: ${id}`);
    // You can replace this with a modal or redirect
  };

  const handlePreview = (text: string) => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(
      text
    )}`;
    window.open(qrUrl, "_blank");
  };

  const columns: GridColDef[] = [
    // { field: "text", headerName: "Short-ID", flex: 2}
    { field: "text", headerName: "URL", flex: 2 },
    { field: "startDate", headerName: "Start Date", flex: 1 },
    { field: "endDate", headerName: "Expiration Date", flex: 1 },
    // { field: "useCase", headerName: "Use Case", flex: 1 },
    {
      field: "actions",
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
            <IconButton onClick={() => handleEdit(params.row.id)}>
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton onClick={() => handleDelete(params.row.id)}>
              <DeleteIcon color="error" />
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
        rows={filteredRows}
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
