
'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { generateClient } from "aws-amplify/data";
import { Amplify} from 'aws-amplify';
import outputs from "@/amplify_outputs.json";
import { Schema } from '@/amplify/data/resource';
import  Analytics  from '@aws-amplify/analytics';



// Amplify.configure(outputs);

export default function ValidateQRCode() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;


  useEffect(() => {
    const validateQRCode = async (): Promise<void> => {
      if (!id) return;


      try {
      const client = generateClient<Schema>();
        const { data } = await client.models.QRCode.get({ shortId: id }, { authMode: "userPool" }); 

        if (!data) {
          router.push('/notfound');
          return;
        }

        const now = new Date();
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);

        if (now < start) {
          router.push('/notstarted');
        } else if (now > end) {
          router.push('/expired');
        } else {
          Analytics.record({
  name: 'QRCodeScanned',
  attributes: {
    shortId: data.shortId,
    context: data.context ?? 'unknown',
    destinationUrl: data.text,
  },
});
          window.location.replace(data.text);
        }
      } catch (error) {
        console.error('Error validating QR code:', error);
      router.push('/error'); // Optional: redirect to a generic error page
      }
    };
// for testing add /validate/[id] to back of url for now
    validateQRCode();
}, [id, router]);
  return (
<div style={{ padding: 20 }}>
    <p>Validating QR Code...</p>
    </div>
  );

}
