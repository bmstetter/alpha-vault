"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { Amplify } from "aws-amplify";
import {
  Button,
  Box,
  Typography,
  Stack,
  Alert,
  TextField,
  Autocomplete,
  FormControl,
  InputLabel,
  OutlinedInput,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import Image from "next/image";
import { useRouter } from "next/navigation";
import outputs from "@/amplify_outputs.json";


Amplify.configure(outputs);

// --- Helper Functions and Data ---
const generateShortId = () => {
  const randomString = () => Math.random().toString(36).substring(2, 8);
  return `${randomString()}-${randomString()}`;
};

const communityOptions = [
  { label: "Wind Crest", group: "Colorado" },
  { label: "Chatsworth", group: "Florida" },
  { label: "Devonshire", group: "Florida" },
  { label: "Emerson Lakes", group: "Florida" },
  { label: "Siena Lakes", group: "Florida" },
  { label: "Tallgrass Creek", group: "Kansas" },
  { label: "Charlestown", group: "Maryland" },
  { label: "Oak Crest", group: "Maryland" },
  { label: "Riderwood", group: "Maryland" },
  { label: "The Grandview", group: "Maryland" },
  { label: "Brooksby Village", group: "Massachusetts" },
  { label: "Linden Ponds", group: "Massachusetts" },
  { label: "Fox Run", group: "Michigan" },
  { label: "Cedar Crest", group: "New Jersey" },
  { label: "Lantern Hill", group: "New Jersey" },
  { label: "Seabrook", group: "New Jersey" },
  { label: "Windsor Run", group: "North Carolina" },
  { label: "Ann's Choice", group: "Pennsylvania" },
  { label: "Maris Grove", group: "Pennsylvania" },
  { label: "Eagles's Trace", group: "Texas" },
  { label: "Highland Springs", group: "Texas" },
  { label: "Ashby Ponds", group: "Virginia" },
  { label: "Avery Point", group: "Virginia" },
  { label: "Greenspring", group: "Virginia" },
  { label: "Woodleigh Chase", group: "Virginia" },
];

const CATEGORY_OPTIONS = ["Asset", "Form", "Campaign", "Feedback"] as const;
type Category = typeof CATEGORY_OPTIONS[number];

type Props = {
  onQRCodeCreated?: () => void;
};

export default function GenerateNew({ onQRCodeCreated }: Props) {
  const [url, setUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // generic message modal (errors/info)
  const [messageText, setMessageText] = useState("");
  const [showMessageBox, setShowMessageBox] = useState(false);

  // success modal state
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdShort, setCreatedShort] = useState<string | null>(null);

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [expirationDate, setExpirationDate] = useState<Date | null>(null);
  const [shortId, setShortId] = useState<string>(generateShortId());
  const [community, setCommunity] = useState<string>("");
  const [category, setCategory] = useState<Category | "">("");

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
        

const validateUrl = `${window.location.replace}/validate/${shortId}`;
const dataUrl = await QRCode.toDataURL(validateUrl, {
          errorCorrectionLevel: "H",
          width: 128,
          margin: 2,
          color: { dark: "#000000", light: "#ffffff" },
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
    try {
      const client = generateClient<Schema>();

      // Preflight: duplicate shortId?
      const existing = await client.models.QRCode.get({ shortId });
      if (existing.data) {
        setMessageText(
          "Short ID already exists. Please edit the Short ID or generate a new one."
        );
        setShowMessageBox(true);
        return;
      }

      const payload = {
        shortId,
        text: url.trim(),
        category: category as Category,
        context: community.trim(),
        startDate: startDate!.toISOString(),
        endDate: expirationDate!.toISOString(),
      };

      const res = await client.models.QRCode.create(payload);
      if (res.errors?.length) {
        setMessageText(
          res.errors.map((e) => e.message ?? "Unknown error").join("\n")
        );
        setShowMessageBox(true);
        return;
      }
    
      if (data) {
        if (onQRCodeCreated) onQRCodeCreated();
        router.push(`/assets/${shortId}`); // redirect here
      }
    } catch (error) {
      console.error(error);
      setMessageText(error?.message || "Error occurred while saving QR Code.");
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
          <Box>
            <FormControl fullWidth size="small" variant="outlined">
              <InputLabel htmlFor="url-input">Paste URL</InputLabel>
              <OutlinedInput
                id="url-input"
                label="Paste URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </FormControl>
          </Box>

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

          {/* Category (clearable Autocomplete) */}
          <Autocomplete
            options={[...CATEGORY_OPTIONS] as unknown as string[]}
            value={category || null}
            onChange={(_, newValue) =>
              setCategory((newValue as Category) || "")
            }
            renderInput={(params) => (
              <TextField {...params} label="Category" fullWidth size="small" />
            )}
            disableClearable={false}
            clearOnEscape
            isOptionEqualToValue={(option, value) => option === value}
          />

          {/* Community */}
          <Autocomplete
            options={communityOptions.map((c) => c.label)}
            groupBy={(option) => {
              const match = communityOptions.find((c) => c.label === option);
              return match?.group || "Other";
            }}
            value={community}
            onChange={(_, newValue) => setCommunity(newValue || "")}
            onInputChange={(_, newInputValue) => setCommunity(newInputValue)}
            renderInput={(params) => (
              <TextField {...params} label="Community" fullWidth size="small" />
            )}
            isOptionEqualToValue={(option, value) => option === value}
          />

          <TextField
            label="Short ID"
            value={shortId}
            onChange={(e) => setShortId(e.target.value)}
            fullWidth
            size="small"
            helperText="Format: abc123-def456"
          />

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

          <Button
            variant="contained"
            fullWidth
            onClick={handleComplete}
            disabled={!allFieldsValid}
          >
            Complete &amp; Save
          </Button>
        </Stack>
      </main>

      {/* Generic message / error modal */}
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

      {/* ✅ Success modal with choices: Exit or Visit Asset Page */}
      {showSuccessModal && (
        <>
          <Box
            sx={{
              position: "fixed",
              inset: 0,
              bgcolor: "rgba(0,0,0,0.4)",
              zIndex: 1400,
            }}
          />
          <Box
            sx={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              bgcolor: "background.paper",
              boxShadow: 4,
              p: 3,
              borderRadius: 1,
              zIndex: 1401,
              minWidth: 320,
              textAlign: "center",
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-saved-title"
          >
            <Typography id="qr-saved-title" variant="h6" gutterBottom>
              QR Code Saved
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              {createdShort
                ? `ID: ${createdShort}`
                : "Your QR code has been saved successfully."}
            </Typography>

            <Stack spacing={1}>
              <Button
                variant="contained"
                onClick={() => {
                  if (createdShort) router.push(`/assets/${createdShort}`);
                }}
                fullWidth
              >
                Visit Asset Page
              </Button>
              <Button
                variant="outlined"
                onClick={() => setShowSuccessModal(false)}
                fullWidth
              >
                Exit
              </Button>
            </Stack>
          </Box>
        </>
      )}
    </>
  );
}