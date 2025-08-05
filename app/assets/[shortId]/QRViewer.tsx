// "use client";

// import { useEffect, useState } from "react";
// import { generateClient } from "aws-amplify/data";
// import type { Schema } from "@/amplify/data/resource";
// import QRCode from "qrcode";
// import Image from "next/image";
// import { Box, Typography, Stack, Alert } from "@mui/material";

// type Props = {
//   shortId: string;
// };

// export default function QRViewer({ shortId }: Props) {
//   const [data, setData] = useState<Schema["QRCode"]["type"] | null>(null);
//   const [qrImage, setQrImage] = useState<string | null>(null);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     const fetchQRCode = async () => {
//       try {
//         const client = generateClient<Schema>();
//         const { data, errors } = await client.models.QRCode.get({ shortId });

//         if (!data || errors) {
//           setError("QR code not found.");
//           return;
//         }

//         setData(data);

//         const qr = await QRCode.toDataURL(data.text);
//         setQrImage(qr);
//       } catch (err) {
//         console.error(err);
//         setError("Failed to load QR code.");
//       }
//     };

//     fetchQRCode();
//   }, [shortId]);

//   if (error) {
//     return <Typography color="error">{error}</Typography>;
//   }

//   if (!data || !qrImage) {
//     return <Typography>Loading...</Typography>;
//   }

//   return (
//     <main style={{ maxWidth: 480, margin: "auto", padding: 24 }}>
//       <Stack spacing={2}>
//         <Typography variant="h5">QR Code for: {shortId}</Typography>
//         <Box textAlign="center">
//           <Image src={qrImage} alt="QR Code" width={200} height={200} />
//         </Box>
//         <Alert severity="info">URL: {data.text}</Alert>
//       </Stack>
//     </main>
//   );
// }
