import React from 'react';

export default function NotStarted() {
  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f8f8',
        flexDirection: 'column',
        textAlign: 'center',
      }}
    >
      <h1 style={{ color: '#333' }}>This QR Code Is Not Active Yet</h1>
      <p style={{ color: '#666', maxWidth: '400px' }}>
        The link you followed is not yet available. Please check back later or contact the source for more information.
      </p>
    </div>
  );
}