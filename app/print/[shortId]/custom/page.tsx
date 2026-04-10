
"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import { type Schema } from "@/amplify/data/resource";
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
  Slider, 
  RadioGroup,
  FormLabel,
  Radio,
  Divider
} from "@mui/material";
import QRCode from "qrcode";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";



Amplify.configure(outputs);

export default function CustomPrintPage() {
  type ImagePlacement = "none" | "top" | "qr";
  const { shortId } = useParams() as { shortId: string };
  const [record, setRecord] = React.useState<Schema["QRCode"]["type"] | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [customizing, setCustomizing] = React.useState(true);
  const [imageSrc, setImageSrc] = React.useState<string | null>(null);
  const [imageName, setImageName] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null); 
  const [useCase, setUseCase] = React.useState<string >('');
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
 


  const client = generateClient<Schema>();



  const [layoutOptions, setLayoutOptions] = React.useState({
    showLogo: true,
    showUseCase: true,
    showScanLabel: true,
    showUrlText: true,
    showStartDate: true,
    showExpireDate: true,
    showDefaultText: true,
    qrBorderColor: "#000000",
    qrBackgroundColor: "#ffffff",
    fontFamily: "sans-serif", 
    textAlign: "center" as "center" | "left" | "right",
    imagePlacement: "none" as ImagePlacement,
    embedSizePct: 22,
    embedShape: "square" as "square" | "circle",
    qrSize: 256 as 160 | 192 | 256 | 320 | 384,
    logoUrl: "/ericksonlogo.png"


  });

  React.useEffect(() => {
    (async () => {
      const res = await client.models.QRCode.get({ shortId }, { authMode: "userPool" });
      setRecord(res.data ?? null);
      setUseCase(res.data?.useCase ?? '');
    })();
  }, [shortId]);

  React.useEffect(() => {
    if (!record) return;
    const url = `${window.location.origin}/validate/${record.shortId}`;
    QRCode.toDataURL(url, {
      errorCorrectionLevel: "H",
      width: layoutOptions.qrSize,
      margin: 1,
      color: {
        dark: layoutOptions.qrBorderColor,
        light: layoutOptions.qrBackgroundColor,
      },
    }).then(setQrDataUrl);
  }, [record, layoutOptions.qrSize, layoutOptions.qrBorderColor, layoutOptions.qrBackgroundColor]);

  if (!record || !qrDataUrl) {
    return <main style={{ padding: 32 }}>Loading…</main>;
  }


  function handleFiles(files:FileList | File[]){
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")){
      alert("Please upload an image");
      return;
    }
    if (file.size > 5 * 1024 * 1024){
      alert("Image is too large. Please choose a file under 5MB.");
      return;
    }
const reader = new FileReader();
reader.onload = () => {
  setImageSrc(reader.result as string);
  setImageName(file.name);
};
reader.onerror = () => alert("Failed to read the image file.");
reader.readAsDataURL(file);
  }
function onDrop(e: React.DragEvent<HTMLDivElement>){
  e.preventDefault();
  handleFiles(e.dataTransfer.files);
}
function openFileClicker() {
  fileInputRef.current?.click();
}
function clearImage(){
  setImageSrc(null);
  setImageName(null);
}  

async function saveUseCase(){
  if(!record) return;
  setSaving(true);
  setSaveError(null);
  try{
    const updated = await client.models.QRCode.update(
      {shortId: record.shortId, useCase },
      { authMode: "userPool"}
    );
    setRecord(updated.data ?? record);
  }catch(e: any){
    setSaveError(e?.message ?? 'failed to save');
  }finally{
    setSaving(false);
  }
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
                <Button variant="outlined" color="secondary" onClick={async() => { 
                  await saveUseCase();
                  window.print();
                  }}
                  >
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
                {layoutOptions.showUseCase && (
              <TextField
              label= "Edit Use Case"
              value={useCase}
              onChange={(e) => setUseCase(e.target.value)}
              onBlur={saveUseCase}
              fullWidth
              multiline
              minRows={2}
              className="no-print"
              />
              
              
            )}

                 <FormControlLabel
                  control={<Switch checked={layoutOptions.showScanLabel} onChange={(e) => setLayoutOptions({ ...layoutOptions, showScanLabel: e.target.checked })} />}
                  label="Show 'Scan Me!'"
                />
                 <FormControlLabel
                  control={<Switch checked={layoutOptions.showUrlText} onChange={(e) => setLayoutOptions({ ...layoutOptions, showUrlText: e.target.checked })} />}
                  label="Show URL"
                />
                 <FormControlLabel
                  control={<Switch checked={layoutOptions.showStartDate} onChange={(e) => setLayoutOptions({ ...layoutOptions, showStartDate: e.target.checked })} />}
                  label="Show Start Date"
                />
                <FormControlLabel
                  control={<Switch checked={layoutOptions.showExpireDate} onChange={(e) => setLayoutOptions({ ...layoutOptions, showExpireDate: e.target.checked })} />}
                  label="Show Expiration Date"
                />
                <FormControlLabel
                  control={<Switch checked={layoutOptions.showDefaultText} onChange={(e) => setLayoutOptions({ ...layoutOptions, showDefaultText: e.target.checked })} />}
                  label="Show Default Text"
                />
                
                <TextField label="QR Border Color" type="color" value={layoutOptions.qrBorderColor} onChange={(e) => setLayoutOptions({ ...layoutOptions, qrBorderColor: e.target.value })} />
                <TextField label="Background Color" type="color" value={layoutOptions.qrBackgroundColor} onChange={(e) => setLayoutOptions({ ...layoutOptions, qrBackgroundColor: e.target.value })} />

                <FormControl fullWidth sx={{mt: 2}} variant="outlined">
                  <InputLabel id = "font-family-label">Font Family</InputLabel>
                  <Select labelId="font-family-label" id = "font-family-select"
                  value={layoutOptions.fontFamily} onChange={(e) => setLayoutOptions({ ...layoutOptions, fontFamily: e.target.value as "sans-serif" | "serif" | "monospace", })}
                  label= "Font Family">
                    <MenuItem value="sans-serif">Sans-serif</MenuItem>
                    <MenuItem value="serif">Serif</MenuItem>
                    <MenuItem value="monospace">Monospace</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth sx ={{ mt: 2}} variant="outlined">
                  <InputLabel id = "text-align-family">Text Align</InputLabel>
                  <Select labelId="text-align-family" id = "text-align-select"
                   value={layoutOptions.textAlign} onChange={(e) => setLayoutOptions({ ...layoutOptions, textAlign: e.target.value as "center" | "left" | "right" })}
                   label = "Text Align">
                    <MenuItem value="center">Center</MenuItem>
                    <MenuItem value="left">Left</MenuItem>
                    <MenuItem value="right">Right</MenuItem>
                  </Select>
                </FormControl>
                <Divider sx = {{my: 2}}/>
                  <FormLabel>Uploaded Image</FormLabel>
                  <Box 
                    role="region"
                    aria-label="Image upload dropzone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={onDrop}
                    sx={{
                    border: "2px dashed",
                    borderColor: "divider",
                    borderRadius: 2,
                    p: 2,
                    textAlign: "center",
                    bgcolor: "background.default",
                    }}
                    className="no-print"
                  >
                    {imageSrc ? (
                      <Box sx = {{display: "flex", alignItems: "center", gap: 2 }}>
                        <img
                        src = {imageSrc}
                        alt = "Upload Preview"
                        style={{ height: 48, width: 48, objectFit: "cover", borderRadius: 6 }}
                        />
                        
                      <Typography variant="body2" sx={{ flex: 1 }}>
                      {imageName}
                      </Typography>
                      <Button variant="outlined" onClick={clearImage}>Remove</Button>
                      </Box>
                    ) : (
                          
                    <Stack alignItems="center" spacing={1}>
                    <Typography variant="body2">
                     Drag & drop an image here, or
                    </Typography>
                    <Button variant="outlined" onClick={openFileClicker}>Choose File</Button>
                    <Typography variant="caption" color="text.secondary">
                    JPG, PNG, GIF, WEBP (max 5MB)
                    </Typography>
                    </Stack>

                    )}
                    
                    <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                     />
                    </Box>

                      
                {/* Placement options */}
                <FormControl component="fieldset">
                <FormLabel>Image Placement</FormLabel>
                 <RadioGroup
                  row
                  value={layoutOptions.imagePlacement}
                  onChange={(e) =>
                  setLayoutOptions({ ...layoutOptions, imagePlacement: e.target.value as ImagePlacement })
                  }
                  >
                  <FormControlLabel value="none" control={<Radio />} label="None" />
                  <FormControlLabel value="top" control={<Radio />} label="Top of Page" />
                  <FormControlLabel value="qr" control={<Radio />} label="Embed in QR" />
                  </RadioGroup>
                  </FormControl>

                  {/* Embedding controls (when placing inside QR) */}
                  {layoutOptions.imagePlacement === "qr" && (
                    <Stack spacing={2} sx={{ mt: 1 }}>
                  <FormControl fullWidth>
                  <InputLabel>Embedded Shape</InputLabel>
                  <Select
                  value={layoutOptions.embedShape}
                  label="Embedded Shape"
                  onChange={(e) =>
                  setLayoutOptions({
                  ...layoutOptions,
                  embedShape: e.target.value as "square" | "circle",
                  })
                   }
                    >
                  <MenuItem value="square">Square</MenuItem>
                  <MenuItem value="circle">Circle</MenuItem>
                  </Select>
                  </FormControl>

                  <Typography variant="body2">Embedded Size</Typography>
                  <Slider
                    min={10}
                    max={40}
                    step={1}
                    value={layoutOptions.embedSizePct}
                    onChange={(_, v) =>
                    setLayoutOptions({ ...layoutOptions, embedSizePct: v as number })
                    }
                    valueLabelDisplay="auto"
                    aria-label="Embedded image size percentage"
                    />
                    <Typography variant="caption" color="text.secondary">
                    Tip: Keep under ~25% of the QR width for reliable scanning.
                   </Typography>
                  </Stack>
                  )}

                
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
      gap: 2,
      fontFamily: layoutOptions.fontFamily,
      textAlign: layoutOptions.textAlign,
 }}>
          <Card sx={{
          p: 3, 
          textAlign: layoutOptions.textAlign, 
          boxShadow: 4, 
          width: customizing ? "auto" : "100%",
          maxWidth: customizing ? "none" : "800px",
 }}>
            
{(layoutOptions.imagePlacement === "top" && imageSrc) ? (
  <Box sx={{ mb: 4 }}>
    <img
      src={imageSrc}
      alt="Top image"
      style={{ maxWidth: 240, height: "auto", borderRadius: 6 }}
    />
  </Box>
) : (
  layoutOptions.showLogo && layoutOptions.logoUrl && (
    <Box sx={{ mb: 4 }}>
      <img
        src={layoutOptions.logoUrl}
        alt="Brand logo"
        style={{ maxWidth: 240, height: "auto" }}
      />
    </Box>
  )
)}


            {layoutOptions.showUseCase && (
              <Typography 
              variant="body1"
              sx={{mt: 1}}
              className="print-only"
              >
                {useCase}
              </Typography>
            )}

            
{layoutOptions.showScanLabel && (
      <Typography
        variant="h3"
        sx={{ mt: 4, fontFamily: layoutOptions.fontFamily }}
        gutterBottom
      >
        Scan me!
      </Typography>
    )}


            
{/* QR with optional embedded image overlay */}
<Box
  sx={{
    position: "relative",
    display: "inline-block",
    padding: 3,
    border: `4px solid ${layoutOptions.qrBorderColor}`,
    borderRadius: 4,
    backgroundColor: layoutOptions.qrBackgroundColor,
    boxShadow: 3,
  }}
>
  <img
    src={qrDataUrl}
    alt={`QR Code for ${record.targetUrl}`}
    width={layoutOptions.qrSize}
    height={layoutOptions.qrSize}
    style={{ display: "block" }}
  />

  {imageSrc && layoutOptions.imagePlacement === "qr" && (
    <Box
      sx={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: `${(layoutOptions.qrSize * layoutOptions.embedSizePct) / 100}px`,
        height: `${(layoutOptions.qrSize * layoutOptions.embedSizePct) / 100}px`,
        borderRadius: layoutOptions.embedShape === "circle" ? "50%" : 6,
        overflow: "hidden",
        boxShadow: 1,
        bgcolor: "#fff",
      }}
    >
      <img
        src={imageSrc}
        alt="Embedded in QR"
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </Box>
  )}
</Box>
{layoutOptions.showDefaultText && (
            <Typography variant="body1" sx={{ mt: 2, mb: 4, fontFamily:layoutOptions.fontFamily }}>
              Scan with your phone to validate!
            </Typography> 
)}
{layoutOptions.showUrlText && (
            <Typography variant="body1" display="block" sx={{ mt: 4, wordBreak: "break-all", fontFamily: layoutOptions.fontFamily }}>
              <strong>URL:</strong> {record.targetUrl}
            </Typography>
)}
            <Box sx={{ mt: 4 }}>
              {layoutOptions.showStartDate && record.startDate && (
                <Typography variant="body1" sx= {{fontFamily: layoutOptions.fontFamily}}>
                  <strong>Start Date:</strong> {new Date(record.startDate).toLocaleString()}
                </Typography>
              )}
              {layoutOptions.showExpireDate && record.endDate && (
                <Typography variant="body1" sx={{ mt: 1, fontFamily: layoutOptions.fontFamily}}>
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
