"use client"; 

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useState, useEffect } from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import "./../app/app.css";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import "@aws-amplify/ui-react/styles.css";
import StagingBar from "@/components/StagingBar";
import TopNavBar from "@/components/TopNavBar";
import GenerateNew from "@/components/GenerateNew";
import Footer from "@/components/Footer";
import { ApiKey } from "aws-cdk-lib/aws-apigateway";
import { userAgent } from "next/server";
import QRCodeHistory from "@/components/QRCodeHistory";

Amplify.configure(outputs);

// const client = generateClient<Schema>();
  
export default function App() {
  const [QRCodes, setQRCodes] = useState<Schema["QRCode"]["type"][]>([]);
  // const [QRCodeHistory, setQRCodeHistory = useState<Schema["QRCode"]["type"][]>([]);


// useEffect(() => {
//   // const client = generateClient<Schema>();
//     const fetchQRCodes = async () => {
//       // const { data, errors } = await client.models.QRCode.list();
//       if (data) setQRCodes(data);
//       if (errors) console.error(errors);
//     };
                  
// fetchQRCodes();
//   }, []);

  useEffect(() => {
    const fetchQRCodes = async () => {
      try {
        // const client = getAmplifyClient();
        const client = generateClient<Schema>();  
        const { data, errors } = await client.models.QRCode.list();
        if (data) setQRCodes(data);
        if (errors) console.error(errors);
      } catch (error) {
        console.error('Failed to fetch QR codes:', error);
      }
    };

    fetchQRCodes();
  }, []);
 
  const handleDelete = async (id: string) => {
    try {
      const client = generateClient<Schema>();
      await client.models.QRCode.delete({id});

      setQRCodes((prev) => prev.filter((qr) => qr.id !== id));
    } catch (error) {
console.error("Failed to delete QR code: ", error);
    }
  };
  
    
    return (
      <main>
        <GenerateNew />
        <QRCodeHistory QRCodes={QRCodes} handleDelete={handleDelete} />    

{/* <ul> */}
        
{/* {QRCodes.map((qr) => (
    <li key={qr.id}>
      <strong>{qr.text}</strong>
      {qr.startDate && <p>Start: {new Date(qr.startDate).toLocaleDateString()}</p>}
      {qr.endDate && <p>Expires: {new Date(qr.endDate).toLocaleDateString()}</p>}
      {qr.useCase && <p>Use Case: {qr.useCase}</p>}
    </li>
  ))}
</ul> */}

    </main>
  );
};

function getAmplifyClient() {
  throw new Error("Function not implemented.");
}
