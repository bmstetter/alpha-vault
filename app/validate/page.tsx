'use client';

import { Suspense } from 'react';
import ValidateClient from './ValidateClient';

export default function ValidatePage() {
  return (
    <Suspense fallback={<p>Validating QR code...</p>}>
      <ValidateClient />
    </Suspense>
  );
}
