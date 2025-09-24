"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import {
  Button, Box, Typography,
  Stack, TextField, Autocomplete,
  FormControl, InputLabel, OutlinedInput, FormControlLabel, Checkbox, ToggleButtonGroup, ToggleButton
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useRouter } from "next/navigation";
import outputs from "@/amplify_outputs.json";
import LinkIcon from "@mui/icons-material/Link";
import DescriptionIcon from "@mui/icons-material/Description";
import VideoLibraryIcon from "@mui/icons-material/VideoLibrary";
import Image from "next/image";

import { GraphQLResult } from 'aws-amplify/api'
import { create } from "domain";

// Amplify.configure(outputs);

const generateShortId = () => {
  const randomString = () => Math.random().toString(36).substring(2, 8);
  return `${randomString()}-${randomString()}`;
};

const communityOptions = [
  { label: "ACH" }, { label: "APL" }, { label: "APR" }, { label: "BBV" },
  { label: "CCV" }, { label: "CCI" }, { label: "DVF" }, { label: "ETH" },
  { label: "ELR" }, { label: "FRV" }, { label: "GSV" }, { label: "HSD" },
  { label: "LHN" }, { label: "LPH" }, { label: "MGC" }, { label: "OCV" },
  { label: "RWV" }, { label: "SBV" }, { label: "SLN" }, { label: "TCK" },
  { label: "TGB" }, { label: "WCD" }, { label: "WRC" }, { label: "WCF" },
];

const CATEGORY_OPTIONS = ["Asset", "Form", "Campaign", "Feedback"] as const;
type Category = (typeof CATEGORY_OPTIONS)[number];

const ACCESS_OPTIONS = ["Public", "Private"] as const;
type Access = (typeof ACCESS_OPTIONS)[number];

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
  const [createdShort, setCreatedShort] = useState<string> ("");

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [expirationDate, setExpirationDate] = useState<Date | null>(null);
  const [shortId, setShortId] = useState<string>(generateShortId());
  const [community, setCommunity] = useState<string>("");
  

  


const [useStartDate, setUseStartDate] = useState(false);
const [useExpirationDate, setUseExpirationDate] = useState(false);

const [category, setCategory] = useState<Category | "">("");


type Category = "url" | "form" | "document/video";


const handleCategoryChange = (
  event: React.MouseEvent<HTMLElement>,
  newCategory: Category | null
) => {
  if (newCategory !== null) {
    setCategory(newCategory);
  }
};
  // NEW: Access with default "Private"
  const [access, setAccess] = useState<Access>("Private");

  
  const validUrl = (s: string) => { try { new URL(s.trim()); return true; } catch { return false; }};

const allFieldsValid = React.useMemo(() => {
  const hasStartDate = !useStartDate || (startDate instanceof Date && !isNaN(startDate.getTime()));
  const hasExpirationDate = !useExpirationDate || (
    expirationDate instanceof Date &&
    (!useStartDate || !startDate || expirationDate > startDate) &&
    expirationDate > new Date()
  );

    const shortOk = /^[a-z0-9]{6}-[a-z0-9]{6}$/i.test(createdShort);

  return Boolean(
    url.trim() &&
    validUrl(url) &&
    hasStartDate &&
    hasExpirationDate &&
    shortOk &&
    community.trim() &&
    category !== ""
  );
}, [url, startDate, expirationDate, createdShort, community, category, access, useStartDate, useExpirationDate]);



  const router = useRouter();

  
  const handleComplete = async () => {
  try {
    const client = generateClient<Schema>();

    // Check for duplicate shortId
    // const existing = await client.models.QRCode.get({ shortId });
    // if (existing.data) {
    //   setMessageText("Short ID already exists. Please edit the Short ID or generate a new one.");
    //   setShowMessageBox(true);
    //   return;
    // }

  
const payload: {
  createdShort: string;
  text: string;
  category: Category;
  context: string;
  startDate?: string;
  endDate?: string;
} = {
  createdShort,
  text: url.trim(),
  category: category as Category,
  context: community.trim(),
     // save Access
};

if (useStartDate && startDate instanceof Date && !isNaN(startDate.getTime())) {
  payload.startDate = startDate.toISOString();
}
if (useExpirationDate && expirationDate instanceof Date && !isNaN(expirationDate.getTime())) {
  payload.endDate = expirationDate.toISOString();
}

  

//     const res = await client.queries.createQrCode({
//   text: url.trim(),
//   category: category as string,
//   context: community.trim(),
//   access,
//   startDate: useStartDate && startDate ? startDate.toISOString() : undefined,
//   endDate: useExpirationDate && expirationDate ? expirationDate.toISOString() : undefined,
//   shortId: createdShort,
// });


const res = await client.graphql({
  query: `
    mutation CreateQrCode(
      $text: String!
      $category: String!
      $context: String
      $access: String
      $startDate: AWSDateTime
      $endDate: AWSDateTime
      $shortId: String
    ) {
      createQrCode(
        text: $text
        category: $category
        context: $context
        access: $access
        startDate: $startDate
        endDate: $endDate
        shortId: $shortId
      ) {
        shortId
        text
        category
        context
        access
        startDate
        endDate
        owner
        scanCount
        createdAt
        updatedAt
      }
    }
  `,
  variables: {
    text: url.trim(),
    category: category as string,
    context: community.trim(),
    access,
    startDate: useStartDate && startDate ? startDate.toISOString() : undefined,
    endDate: useExpirationDate && expirationDate ? expirationDate.toISOString() : undefined,
    shortId: createdShort
  },
});


if ('data' in res && res.data?.createQrCode) {
  const created = res.data.createQrCode;


setCreatedShort(created.$shortId);


    // Generate QR code after saving
    const validateUrl = `${window.location.origin}/validate/${created.shortId}`;
    const dataUrl = await QRCode.toDataURL(validateUrl, {
      errorCorrectionLevel: "H",
      width: 128,
      margin: 2,
      color: { dark: "#000000", light: "#ffffff" },
    });
  
    setQrDataUrl(dataUrl);
  }
    onQRCodeCreated?.();

    
    setCreatedShort(createdShort);
    setShowSuccessModal(true);
  } catch (error: any) {
    console.error(error);
    setMessageText(error?.message || "Error occurred while saving QR Code.");
    setShowMessageBox(true);
  }
}

const handleGenerateShortId = async () => {
  try {
    const response = await fetch('/data/'); 
    const data = await response.json();
    if (data.shortId) {
      setShortId(data.shortId);
      setCreatedShort(data.shortId);
    } else {
      throw new Error("No shortId returned");
    }
  } catch (error) {
    console.error("Failed to generate short ID:", error);
    setMessageText("Failed to generate short ID.");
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
    link.download = `${createdShort || "qr-code"}.png`;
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
    <main style={{ maxWidth: 960, margin: "auto", padding: 16 }}>
      <Typography variant="h4" gutterBottom>
        Generate QR Code
      </Typography>

  


<Stack spacing={2} alignItems="center" sx = {{mb: 4}}>
  <Typography variant="h6">Select Category</Typography>
 
  <ToggleButtonGroup
    value={category}
    exclusive
    onChange={handleCategoryChange}
    aria-label="Category selection"
    
  >
    <ToggleButton value="url" aria-label="URL">
      <LinkIcon />
      <Typography variant="body2" ml={1}>URL</Typography>
    </ToggleButton>
    <ToggleButton value="form" aria-label="Form">
      <DescriptionIcon />
      <Typography variant="body2" ml={1}>Form</Typography>
    </ToggleButton>
    <ToggleButton value="document/video" aria-label="Document or Video">
      <VideoLibraryIcon />
      <Typography variant="body2" ml={1}>Document/Video</Typography>
    </ToggleButton>
  </ToggleButtonGroup>
</Stack>



      <Box sx={{ display: "flex", gap: 4 }}>
        {/* Left side: Form inputs */}
        <Box sx={{ flex: 1 }}>
          <Stack spacing={2}>
            {/* Paste URL */}
            <FormControl fullWidth size="small" variant="outlined">       
<InputLabel htmlFor="url-input">
  {category === "form"
    ? "Paste Form Link"
    : category === "document/video"
    ? "Paste Document or Video Link"
    : "Paste URL"}
  </InputLabel>
              
<OutlinedInput
  id="url-input"
  label={
    category === "form"
      ? "Paste Form"
      : category === "document/video"
      ? "Paste Document or Video Link"
      : "Paste URL"
  }
  value={url}
  onChange={(e) => setUrl(e.target.value)}
/>

            </FormControl>
<LocalizationProvider dateAdapter={AdapterDateFns}>
<FormControlLabel
  control={<Checkbox checked={useStartDate} onChange={(e) => setUseStartDate(e.target.checked)} />}
  label="Use Start Date"
/>
{useStartDate && (
  <DatePicker
    label="Start Date"
    value={startDate}
    onChange={(date) => setStartDate(date)}
    slotProps={{ textField: { size: "small" } }}
    disablePast
  />
)}
<FormControlLabel
  control={<Checkbox checked={useExpirationDate} onChange={(e) => setUseExpirationDate(e.target.checked)} />}
  label="Use Expiration Date"
/>
{useExpirationDate && (
  <DatePicker
    label="Expiration Date"
    value={expirationDate}
    onChange={(date) => setExpirationDate(date)}
    slotProps={{ textField: { size: "small" } }}
    minDate={useStartDate ? startDate || undefined : undefined}
  />
)}
</LocalizationProvider>


           {/* Community */}
          <Autocomplete
            options={communityOptions.map((c) => c.label)}
            value={community}
            onChange={(_, newValue) => setCommunity(newValue || "")}
            onInputChange={(_, newInputValue) => setCommunity(newInputValue)}
            renderInput={(params) => (
              <TextField {...params} label="Community" fullWidth size="small" />
            )}
            isOptionEqualToValue={(option, value) => option === value}
          />

            {/* Short ID */}
            <TextField
              label="Short ID"
              value={createdShort}
              onChange={(e) => setShortId(e.target.value)}
              fullWidth
              size="small"
              helperText="Format: abc123-def456"
            />

           

            {/* Save Button */}
            <Button
              variant="contained"
              fullWidth
              onClick={handleComplete}
              disabled={!allFieldsValid}
            >
              Complete & Save
            </Button>
          </Stack>
        </Box>

        {/* Right side: QR Code Preview */}
        {qrDataUrl && (
          <Box
            sx={{
              width: 240,
              border: "1px solid #ccc",
              p: 2,
              borderRadius: 1,
              textAlign: "center",
            
            }}
          >
            <Typography>Target URL</Typography>
            <Typography
              sx={{ wordBreak: "break-word", fontWeight: "bold" }}
              variant="body2"
            >
              {url}
            </Typography>

            <Box mt={2}>
              <Image src={qrDataUrl} alt="QR Code" width={128} height={128} />
            </Box>

            <Stack spacing={1} mt={2}>
              <Button variant="outlined" onClick={handleCopyQRCode} fullWidth>
                Copy QR Code
              </Button>
              <Button variant="outlined" onClick={handleDownloadClick} fullWidth>
                Download QR Code
              </Button>
            </Stack>
          </Box>
        )}
      </Box>
    </main>

    {/* Message Modal */}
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
        </Box>
      </>
    )}

    {/* Success Modal */}
      {/* Success modal */}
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
        <Typography>QR Code created with ID: {createdShort}</Typography>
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

