"use client"

import * as React from "react";
import { useParams, useRouter} from "next/navigation";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { Box, Typography, Stack, Button, Chip, Snackbar, Alert } from "@mui/material";
import QRCode from "qrcode";
import { AuthenticationMode } from "aws-cdk-lib/aws-eks";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";

Amplify.configure(outputs); //May need to add this for now to test since adding seperate layout files

export default function PrintPage() {
    const { shortId } = useParams() as { shortId : string };
    const [ record, setRecord ] = React.useState<Schema["QRCode"]["type"] | null>(null);
    const [ qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
const client = generateClient<Schema>();

React.useEffect(() => {
  
    (async () => {
        const res = await client.models.QRCode.get({ shortId } , { authMode: "userPool"});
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
      color: { dark: "#000000", light: "#ffffff" },
    }).then(setQrDataUrl);
  }, [record]);

  
if (!record || !qrDataUrl) return <main style={{ padding: 32 }}>Loading…</main>;

return(
    <main
    style={{
        padding: 32,
        fontFamily: "sans-serif",
        textAlign: "center",
        backgroundColor: "fff",
    }}
   
    >
       <Box sx = {{  mb: 4}}>
        <img src="/ericksonlogo.png" alt="Logo"/>
        </Box>

        <Box sx = {{ mb: 3}}>
          
{record.useCase && (
  <Typography variant="body1" sx={{ mt: 2 }}>
    <strong>Use Case:</strong> {record.useCase}
  </Typography>
)}

        </Box>
        {/* <Box sx = {{ mb: 5}}>
            <h1>Erickson Senior Living</h1>
        </Box> */}
        <Typography variant="h3" mt={8} gutterBottom>
        Scan me!
        </Typography>
        <Box 
        sx = {{
            display: "inline-block",
            padding: 3,
        border: "4px solid #000",
        borderRadius: 4,
        backgroundColor: "#fff",
        boxShadow: 3,
             }}
 >
    <img src = {qrDataUrl} alt = "Qr Code" width = {256} height = {256}/>
 </Box>
<Typography variant = "body1" sx ={{ mt: 2, mb : 4 }}>
    Scan with your phone to validate!
</Typography>
<Typography variant = "body1" display="block" sx = {{ mt: 4}}>
    <strong>URL: </strong> {record.text}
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

    </main>
);
}