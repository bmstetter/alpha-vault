"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { Button, Box,Typography, Stack, Alert, TextField } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import Image from "next/image";
import { useRouter } from "next/navigation";
import outputs from "@/amplify_outputs.json";
import { Amplify } from "aws-amplify";

Amplify.configure(outputs);

type Props = {
  onQRCodeCreated?: () => void; // made optional
};

const generateShortId = () => {
  const randomString = () =>
    Math.random().toString(36).substring(2, 8);
  return `${randomString()}-${randomString()}`;
};

export default function GenerateNew({ onQRCodeCreated }: Props) {
  const [url, setUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const [showMessageBox, setShowMessageBox] = useState(false);

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [expirationDate, setExpirationDate] = useState<Date | null>(null);
  const [shortId, setShortId] = useState<string>(generateShortId());

  const router = useRouter(); 

  useEffect(() => {
    const generateQRCode = async () => {
      if (!url || !startDate || !expirationDate) {
        setQrDataUrl(null);
        return;
      }

      try {
        new URL(url.trim());
      } catch {
        setQrDataUrl(null);
        return;
      }

      if (expirationDate <= startDate || expirationDate <= new Date()) {
        setQrDataUrl(null);
        return;
      }

      try {
        

const validateUrl = `${window.location.origin}/validate?id=${shortId}`;
const dataUrl = await QRCode.toDataURL(validateUrl, {
          errorCorrectionLevel: "H",
          width: 128,
          margin: 2,
          color: {
            dark: "#000000",
            light: "#ffffff",
          },
        });
        setQrDataUrl(dataUrl);
      } catch (err) {
        console.error(err);
        setMessageText("Failed to generate QR Code.");
        setShowMessageBox(true);
      }
    };

    generateQRCode();
  }, [url, startDate, expirationDate]);

  const handleComplete = async () => {
    if (!shortId.match(/^[a-z0-9]{6}-[a-z0-9]{6}$/i)) {
      setMessageText("Short ID format invalid. Use abc123-def456.");
      setShowMessageBox(true);
      return;
    }

    if (!url || !startDate || !expirationDate || !qrDataUrl) {
      setMessageText("Please complete all fields correctly.");
      setShowMessageBox(true);
      return;
    }

    try {
      const client = generateClient<Schema>();
      const { data, errors } = await client.models.QRCode.create({
        shortId,
        text: url.trim(),
        context: "ABC",
        startDate: startDate.toISOString(),
        endDate: expirationDate.toISOString(),
      });

      if (errors) {
        console.log(errors);
        setMessageText("Failed to save QR Code.");
        setShowMessageBox(true);
        return;
      }
    
      if (data) {
        if (onQRCodeCreated) onQRCodeCreated();
        router.push(`/assets/${shortId}`); // redirect here
      }
    } catch (error) {
      console.error(error);
      setMessageText("Error occurred while saving QR Code.");
      setShowMessageBox(true);
    }
  };

const handleCopyQRCode = async () => {
  try {
    if (!qrDataUrl) {
      setMessageText("No QR Code available to copy.");
      setShowMessageBox(true);
      return;
    }               
  
   const response = await fetch(qrDataUrl);
    const blob = await response.blob();

    await navigator.clipboard.write([
      new ClipboardItem({ [blob.type]: blob }),
    ]);

    setMessageText("QR Code image copied to clipboard.");
    setShowMessageBox(true);
  } catch (error) {
    console.error(error);
    setMessageText("Failed to copy QR Code image.");
    setShowMessageBox(true);
  }
};


  
  const handleDownloadClick = () => {
  try {
    if(!qrDataUrl){
      setMessageText("No QR Code available to download.");
      setShowMessageBox(true);
      return;
    }
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${shortId || "qr-code"}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setMessageText("QR code downloaded successfully.");
    setShowMessageBox(true);
  } catch{
    setMessageText("Failed to download QR code.")
    setShowMessageBox(true);

  }
}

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
          />

          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label="Select Start Date"
              value={startDate}
              onChange={(date) => setStartDate(date)}
              slotProps={{ textField: { size: "small" } }}
              disablePast
            />

            <DatePicker
              label="Select Expiration Date"
              value={expirationDate}
              onChange={(date) => setExpirationDate(date)}
              slotProps={{ textField: { size: "small" } }}
              minDate={startDate || undefined}
            />
          </LocalizationProvider>

          {startDate && expirationDate && (
            <Alert severity="info" variant="outlined">
              Date Range:{" "}
              <strong>
                {startDate.toLocaleDateString()} –{" "}
                {expirationDate.toLocaleDateString()}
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
                <Image src={qrDataUrl} alt="QR Code" width={128} height={128} />
              </Box>
 <Stack spacing ={1} mt={2}>
              <Button
                variant="outlined"
                onClick={handleCopyQRCode}
                sx={{ mt: 2 }}
                fullWidth
              >
                Copy QR Code
              </Button>
               <Button
              variant="outlined"
              onClick={handleDownloadClick}
              fullWidth
              >
                Download QR Code
              </Button>


              </Stack>
            </Box>
          )}

          <TextField
            label="Short ID"
            value={shortId}
            onChange={(e) => setShortId(e.target.value)}
            fullWidth
            size="small"
            helperText="Format: abc123-def456"
          />

          <Button
            variant="contained"
            fullWidth
            onClick={handleComplete}
            disabled={!qrDataUrl}
          >
            Complete & Save
          </Button>
        </Stack>
      </main>

      {showMessageBox && (
        <>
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

            <Button
              onClick={() => router.push("/managecodes")}
              sx={{ mt: 1 }}
              fullWidth
              variant="outlined"
            >
              View in Table
            </Button>
          </Box>
        </>
      )}
    </>
  );
}