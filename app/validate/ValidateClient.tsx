'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { generateClient } from "aws-amplify/data";
import { Schema } from '@/amplify/data/resource';
import { Amplify } from 'aws-amplify';
import outputs from "@/amplify_outputs.json";

Amplify.configure(outputs);

export default function ValidateClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get('id');

  useEffect(() => {
    const validateQRCode = async (): Promise<void> => {
      if (!id) return;

     
try {
      const client = generateClient<Schema>();
      const { data } = await client.models.QRCode.get({ shortId: id });

      if (!data) {
        router.push('/not-found');
        return;
      }

      const now = new Date();
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);

      if (now < start) {
        router.push('/not-started');
      } else if (now > end) {
        router.push('/expired');
      } else {
        window.location.replace(data.text);
      }
    } catch (error) {
      console.error('Error validating QR code:', error);
      router.push('/error'); // Optional: redirect to a generic error page
    }
  };
// for testing add /validate?id= to back of url for now
  validateQRCode();
}, [id, router]);
return (
<div style={{ padding: 20 }}>
    <p>Validating QR Code...</p>
  </div>
);

}