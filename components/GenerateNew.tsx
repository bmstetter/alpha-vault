"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import {Button, Box, Typography, Stack, Alert, TextField, TextFieldProps} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker, DatePickerProps } from '@mui/x-date-pickers/DatePicker';



type Props = {};

export default function GenerateNew(props: Props) {
  const [url, setUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const [showMessageBox, setShowMessageBox] = useState(false);
  const [messageText, setMessageText] = useState("");

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [expirationDate, setExpirationDate] = useState<Date | null>(null);

  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showExpirationDatePicker, setShowExpirationDatePicker] = useState(false);

  useEffect(() => { 
    const client = generateClient<Schema>();
    
    if (qrDataUrl) {
    }
  }, [qrDataUrl]);


  const handleGenerateClick = () => {
    if (!url.trim()) {
      setMessageText("Please enter a valid URL.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }

    try {
      new URL(url.trim());
    } catch {
      setMessageText("Invalid URL format.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }

    setShowStartDatePicker(true);
  };

  const handleStartDateChange = (date: Date | null) => {
    setStartDate(date);
    if (date) {
      setShowExpirationDatePicker(true);
    } else {
      setShowExpirationDatePicker(false);
      setExpirationDate(null);
      setQrDataUrl(null);
    }
  };

  const handleExpirationDateChange = async (date: Date | null) => {
    setExpirationDate(date);

    if (!startDate || !date) {
      setQrDataUrl(null);
      return;
    }

    if (date <= startDate) {
      setMessageText("Expiration date must be after the start date.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }

    if (date <= new Date()) {
      setMessageText("Expiration date must be in the future.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }

    try {
      const dataUrl = await QRCode.toDataURL(url.trim(), {
        errorCorrectionLevel: "H",
        width: 128,
        margin: 2,
        color: {
          dark: "#000000",
          light: "#ffffff",
        },
      });

      const client = generateClient<Schema>();

      await client.models.QRCode.create({
        text: url.trim(),
        useCase: "Generated via frontend",
        startDate: startDate.toISOString(),
        endDate: date.toISOString(),
      });

      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
      setMessageText("Failed to generate QR Code.");
      setShowMessageBox(true);
      setQrDataUrl(null);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessageText("Copied URL to clipboard.");
      setShowMessageBox(true);
    } catch {
      setMessageText("Failed to copy URL.");
      setShowMessageBox(true);
    }
  };

  return (
    <>
      <main style={{ maxWidth: 480, margin: "auto", padding: 16 }}>
        <Typography variant="h4" gutterBottom>
          Generate QR Code
        </Typography>

        <Stack spacing={2}>
          <TextField
            label="Paste URL here"
            variant="outlined"
            fullWidth
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleGenerateClick();
              }
            }}
          />

          {!showStartDatePicker && (
            <Button variant="contained" onClick={handleGenerateClick}>
              Generate New
            </Button>
          )}

          <LocalizationProvider dateAdapter={AdapterDateFns}>
            {showStartDatePicker && (
              <DatePicker
                label="Select Start Date"
                value={startDate}
                onChange={handleStartDateChange}
                slotProps={{ textField: { size: "small" } }}
                disablePast
              />
            )}

            {showExpirationDatePicker && (
              <DatePicker
                label="Select Expiration Date"
                value={expirationDate}
                onChange={handleExpirationDateChange}
                slotProps={{ textField: { size: "small" } }}
                minDate={startDate || undefined}
              />
            )}
          </LocalizationProvider>

          {startDate && expirationDate && (
            <Alert severity="info" variant="outlined">
              Date Range:{" "}
              <strong>
                {startDate.toLocaleDateString()} – {expirationDate.toLocaleDateString()}
              </strong>
            </Alert>
          )}

          {qrDataUrl && (
            <Box 
              sx={{
                border: "1px solid #ccc",
                padding: 2,
                borderRadius: 1,
                textAlign: "center",
              }}
            >
              <Typography>Your URL:</Typography>
              <Typography
                sx={{ wordBreak: "break-word", fontWeight: "bold" }}
                variant="body2"
              >
                {url}
              </Typography>

              <Box mt={2}>
                <img src={qrDataUrl} alt="QR Code" width={128} height={128} />
              </Box>

              <Button
                variant="outlined"
                onClick={handleCopyUrl}
                sx={{ mt: 2 }}
                fullWidth
              >
                Copy URL
              </Button>
            </Box>
          )}
        </Stack>
      </main>

      {showMessageBox && (
        <>
          {/* for dimming background for every popup */}
          <Box
            sx={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              backgroundColor: "rgba(0, 0, 0, 0.4)",
              zIndex: 1299,
            }}
          />

          {/* centering the popup */}
          <Box
            sx={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              backgroundColor: "background.paper",
              boxShadow: 3,
              padding: 2,
              borderRadius: 1,
              zIndex: 1300,
              minWidth: 300,
              textAlign: "center",
            }}
            role="alertdialog"
            aria-modal="true"
          >
            <Typography>{messageText}</Typography>
            <Button
              onClick={() => setShowMessageBox(false)}
              autoFocus
              sx={{ mt: 2 }}
              variant="contained"
              fullWidth
            >
              OK
            </Button>
          </Box>
        </>
      )}
    </>
  );
}
