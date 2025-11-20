
"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import {
  Box,
  Typography,
  Stack,
  Switch,
  TextField,
  FormControlLabel,
  Select,
  MenuItem,
  InputLabel,
  Button,
  FormControl,
  Card,
} from "@mui/material";
import QRCode from "qrcode";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";

Amplify.configure(outputs);

export default function CustomPrintPage() {
  const { shortId } = useParams() as { shortId: string };
  const [record, setRecord] = React.useState<Schema["QRCode"]["type"] | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [customizing, setCustomizing] = React.useState(true);

  const client = generateClient<Schema>();


  const [layoutOptions, setLayoutOptions] = React.useState({
    showLogo: true,
    showUseCase: true,
    qrBorderColor: "#000000",
    qrBackgroundColor: "#ffffff",
    fontFamily: "sans-serif",
    textAlign: "center" as "center" | "left" | "right",
  });

  React.useEffect(() => {
    (async () => {
      const res = await client.models.QRCode.get({ shortId }, { authMode: "userPool" });
      setRecord(res.data ?? null);
    })();
  }, [shortId]);

  React.useEffect(() => {
    if (!record) return;
    const url = `${window.location.origin}/validate/${record.shortId}`;
    QRCode.toDataURL(url, {
      errorCorrectionLevel: "H",
      width: 256,
      margin: 1,
      color: {
        dark: layoutOptions.qrBorderColor,
        light: layoutOptions.qrBackgroundColor,
      },
    }).then(setQrDataUrl);
  }, [record, layoutOptions.qrBorderColor, layoutOptions.qrBackgroundColor]);

  if (!record || !qrDataUrl) {
    return <main style={{ padding: 32 }}>Loading…</main>;
  }

  
return (
    <main style={{ padding: 32 }}>
      <Box sx={{ 
    display: customizing ? "grid" : "flex",
    gridTemplateColumns: customizing ? { xs: "1fr", md: "1fr 2fr" } : "none",
    gap: customizing ? 4 : 0,
    justifyContent: customizing ? "start" : "center",
    alignItems: customizing ? "start" : "center",
    minHeight: "100vh",
    p: 4,

}}>
        
        {/* Left Column - Customization */}
        
          {customizing && (
            <Box>
            <Card sx={{ p: 3, boxShadow: 4 }}>
              <Typography variant="h5" sx={{ mb: 2 }}>Customize Your QR Code</Typography>

              {/* Toggle Buttons */}
              <Box sx={{ mb: 2, display: "flex", gap: 2 }} className="no-print">
                <Button variant="contained" onClick={() => setCustomizing(!customizing)}>
                  {customizing ? "Done Customizing" : "Edit Customization"}
                </Button>
                <Button variant="outlined" color="secondary" onClick={() => window.print()}>
                  Print Page
                </Button>
              </Box>

              {/* Customization Controls */}
              <Stack spacing={2} sx={{ mb: 4 }} className="no-print">
                <FormControlLabel
                  control={<Switch checked={layoutOptions.showLogo} onChange={(e) => setLayoutOptions({ ...layoutOptions, showLogo: e.target.checked })} />}
                  label="Show Logo"
                />
                <FormControlLabel
                  control={<Switch checked={layoutOptions.showUseCase} onChange={(e) => setLayoutOptions({ ...layoutOptions, showUseCase: e.target.checked })} />}
                  label="Show Use Case"
                />
                <TextField label="QR Border Color" type="color" value={layoutOptions.qrBorderColor} onChange={(e) => setLayoutOptions({ ...layoutOptions, qrBorderColor: e.target.value })} />
                <TextField label="Page Color" type="color" value={layoutOptions.qrBackgroundColor} onChange={(e) => setLayoutOptions({ ...layoutOptions, qrBackgroundColor: e.target.value })} />
                <FormControl fullWidth>
                  <InputLabel>Font Family</InputLabel>
                  <Select value={layoutOptions.fontFamily} onChange={(e) => setLayoutOptions({ ...layoutOptions, fontFamily: e.target.value })}>
                    <MenuItem value="sans-serif">Sans-serif</MenuItem>
                    <MenuItem value="serif">Serif</MenuItem>
                    <MenuItem value="monospace">Monospace</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Text Align</InputLabel>
                  <Select value={layoutOptions.textAlign} onChange={(e) => setLayoutOptions({ ...layoutOptions, textAlign: e.target.value as "center" | "left" | "right" })}>
                    <MenuItem value="center">Center</MenuItem>
                    <MenuItem value="left">Left</MenuItem>
                    <MenuItem value="right">Right</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Card>
            </Box>
          )}
        

        {/* Right Column - Preview */}
        <Box sx={{ 
      width: customizing ? "auto" : "100%",
      maxWidth: customizing ? "none" : "100%",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
 }}>
          <Card sx={{
          p: 3, 
          textAlign: layoutOptions.textAlign, 
          boxShadow: 4, 
          width: customizing ? "auto" : "100%",
          maxWidth: customizing ? "none" : "800px",
 }}>
            {layoutOptions.showLogo && (
              <Box sx={{ mb: 4 }}>
                /ericksonlogo.png
              </Box>
            )}

            {layoutOptions.showUseCase && record.useCase && (
              <Typography variant="body1" sx={{ mt: 2 }}>
                <strong>Use Case:</strong> {record.useCase}
              </Typography>
            )}

            <Typography variant="h3" mt={4} gutterBottom>
              Scan me!
            </Typography>

            <Box sx={{
              display: "inline-block",
              padding: 3,
              border: `4px solid ${layoutOptions.qrBorderColor}`,
              borderRadius: 4,
              backgroundColor: layoutOptions.qrBackgroundColor,
              boxShadow: 3,
            }}>
              <img src={qrDataUrl} alt={`QR Code for ${record.text}`} width={256} height={256} />
            </Box>

            <Typography variant="body1" sx={{ mt: 2, mb: 4 }}>
              Scan with your phone to validate!
            </Typography>

            <Typography variant="body1" display="block" sx={{ mt: 4 }}>
              <strong>URL:</strong> {record.text}
            </Typography>

            <Box sx={{ mt: 4 }}>
              {record.startDate && (
                <Typography variant="body1">
                  <strong>Start Date:</strong> {new Date(record.startDate).toLocaleString()}
                </Typography>
              )}
              {record.endDate && (
                <Typography variant="body1" sx={{ mt: 1 }}>
                  <strong>End Date:</strong> {new Date(record.endDate).toLocaleString()}
                </Typography>
              )}
            </Box>
          </Card>
        </Box>
      </Box>

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </main>
  );
}
