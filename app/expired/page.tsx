import React from 'react';

export default function Expired() {
return(
<div style={{
      height: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#f8f8f8',
      flexDirection: 'column',
      textAlign: 'center'
    }}>
      <h1 style={{ color: '#333' }}>This QR Code Has Expired</h1>
      <p style={{ color: '#666', maxWidth: '400px' }}>
        The link you followed is no longer active. Please check with the source or try scanning a new code.
      </p>
    </div>
);

};