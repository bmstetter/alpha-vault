import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import {generateClient} from "aws-amplify/data";
import type {Schema} from "@/amplify/data/resource";
import { getAmplifyClient } from "@/lib/amplify-clients";



const MainContent: React.FC = () => {
  const [url, setUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showMessageBox, setShowMessageBox] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [startDate, setStartDate] = useState("");
  const [expirationDate, setExpirationDate] = useState(""); 

  useEffect(() => { 
    const client = generateClient<Schema>();
    
    if (qrDataUrl) {
    }
  }, [qrDataUrl]);

  const handleGenerateClick = async () => {
    if (url.trim() === "") {
      setMessageText("Please enter a valid URL.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return; 
    }

    try {
      new URL(url.trim()); // validate URL
    } catch {
      setMessageText("Invalid URL format.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }
    
if (startDate && expirationDate) {
    const start = new Date(startDate);
    const end = new Date(expirationDate);
    const now = new Date();
    if (end <= start) {
      setMessageText("Expiration date must be after the start date.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }
    
if (end <= now) {
      setMessageText("Expiration date must be in the future.");
      setShowMessageBox(true);
      setQrDataUrl(null);
      return;
    }

  }

    try {
      const dataUrl = await QRCode.toDataURL(url.trim(), {
        errorCorrectionLevel: "H",
        width: 128,
        margin: 2,
        color: {
          dark: "#000000",
          light: "#ffffff"
        }
      });

const client = generateClient<Schema>();

await client.models.QRCode.create({
  text: url.trim(),
  useCase: 'Generated via frontend',
  startDate: startDate ? new Date(startDate).toISOString() : undefined,
  endDate: expirationDate ? new Date(expirationDate).toISOString() : undefined,
});
setQrDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
      setMessageText("Failed to generate QR Code.");
      setShowMessageBox(true);
      setQrDataUrl(null);
    }
  };
  

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessageText("Copied URL to clipboard.");
      setShowMessageBox(true);
    } catch {
      setMessageText("Failed to copy URL.");
      setShowMessageBox(true);
    }
  };

  return (
    <>
      <main className="main-content">

        <section className="qr-generator">
          <div className="breadcrumb">
            Home &gt; <span className="breadcrumb-current">QR Code Generator</span>
          </div>

          <div className="title-section">
            <h1>Generate QR Code</h1>
          </div>

          <div className="input-section">
            <input
              type="text"
              placeholder="Paste URL here"
              className="url-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleGenerateClick();
                }
              }}
            />
            <button className="generate-btn" onClick={handleGenerateClick}>
              Make QR Code
            </button>
          </div>
          <label htmlFor="start-date">Start Date: </label>
        <input
          type="date"
          className="date-input"    
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          placeholder="Start Date"
/>
<label htmlFor="expiration-date">Expiration Date: </label>
        <input
        type="date"
        className="date-input"
        value={expirationDate}
        onChange={(e) => setExpirationDate(e.target.value)}
        placeholder="Expiration Date"
/>


          <div className="qr-output custom-scrollbar">
            {qrDataUrl ? (
              <>
                <p className="url-display">
                  Your URL: <span>{url}</span>
                </p>
                <div className="qr-code">
                  <img src={qrDataUrl} alt="QR Code" />
                </div>
                <button className="copy-btn" onClick={handleCopyUrl}>
                  Copy URL
                </button>
              </>
            ) : (
              <p className="placeholder-text">Make and paste URL here</p>
            )}
          </div>
        </section>

        <div className="footer-spacer"></div>
      </main>

      {showMessageBox && (
        <div className="message-box" role="alertdialog" aria-modal="true">
          <div className="message-content">
            <p>{messageText}</p>
            <button
              className="message-close-btn"
              onClick={() => setShowMessageBox(false)}
              autoFocus
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default MainContent;