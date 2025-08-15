// "use client";

// import { useAuthenticator } from "@aws-amplify/ui-react";
// import { generateClient } from "aws-amplify/data";
// import "./../app/app.css";
// import { Amplify } from "aws-amplify";
// import outputs from "@/amplify_outputs.json";
// import "@aws-amplify/ui-react/styles.css";
// import { ApiKey } from "aws-cdk-lib/aws-apigateway";
// import { userAgent } from "next/server";
// import React, { useState, useEffect } from "react";
// import GenerateNew from "@/components/GenerateNew";
// import QRCodeHistory from "@/components/QRCodeHistory";
// import type { Schema } from "@/amplify/data/resource";

// Amplify.configure(outputs);

// export default function App() {
//   const [qrCodes, setQrCodes] = useState<Schema["QRCode"]["type"][]>([]);

//   // Fetch existing QR codes on mount
//   useEffect(() => {
//     const fetchQRCodes = async () => {
//       try {
//         const client = generateClient<Schema>();
//         const { data, errors } = await client.models.QRCode.list();

//         if (data) setQrCodes(data);
//         if (errors) console.error("GraphQL errors:", errors);
//       } catch (error) {
//         console.error("Failed to fetch QR codes:", error);
//       }
//     };

//     fetchQRCodes();
//   }, []);

//   // Add new QR code
//   const refreshQRCodes = async () => {
//   console.log("Refreshing QR codes...");
//   try {
//     const client = generateClient<Schema>();
//     const { data, errors } = await client.models.QRCode.list();
//     if (data) {
//       console.log("Fetched QR codes:", data);
//       setQrCodes(data);
//     }
//     if (errors) console.error("GraphQL errors:", errors);
//   } catch (error) {
//     console.error("Failed to refresh QR codes:", error);
//   }
// };

//   // Delete QR code
//   const handleDeleteQRCode = async (shortId: string) => {
//     try {
//       const client = generateClient<Schema>();
//       await client.models.QRCode.delete({ shortId });

//       setQrCodes((prev) => prev.filter((qr) => qr.shortId !== shortId));
//     } catch (error) {
//       console.error("Failed to delete QR code:", error);
//     }
//   };

//   return (
//     <main>
//       <GenerateNew onQRCodeCreated={refreshQRCodes} />
//       <QRCodeHistory QRCodes={qrCodes} handleDelete={handleDeleteQRCode} />
//     </main>
//   );
// }

"use client";

import GenerateNew from "@/components/GenerateNew";
import { useState } from "react";
import Link from "next/link";
import { Button, Box } from "@mui/material";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main style={{ padding: 16 }}>
      <GenerateNew onQRCodeCreated={() => setRefreshKey(prev => prev + 1)} />
        {/* <Box display="flex" justifyContent="center" mb={2}>
          <Link href="/managecodes" passHref>
            <Button variant="outlined" sx={{ mt: 4 }}>Manage QR Codes</Button>
          </Link>
      </Box> */}
    </main>
  );
}
