import React, { useState, useRef, useEffect } from "react";
import QRious from "qrious";

const MainContent: React.FC = () => {
  const [url, setUrl] = useState("");
  const [showQr, setShowQr] = useState(false);
  const [showMessageBox, setShowMessageBox] = useState(false);
  const [messageText, setMessageText] = useState("");
  const qrRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<QRious | null>(null);

  useEffect(() => {
    if (showQr && qrRef.current) {
      if (!qrInstanceRef.current) {
        const canvas = qrRef.current.querySelector("canvas");
        if (canvas) {
          qrInstanceRef.current = new QRious({
            element: canvas,
            size: 128,
            value: url,
            level: "H",
            background: "#fff",
            foreground: "#000",
          });
        }
      } else {
        qrInstanceRef.current.value = url;
      }
    }
  }, [showQr, url]);

  const handleGenerateClick = () => {
    if (url.trim() === "") {
      setMessageText("Please enter a valid URL.");
      setShowMessageBox(true);
      setShowQr(false);
      return;
    }
    try {
      new URL(url.trim());
    } catch {
      setMessageText("Invalid URL format.");
      setShowMessageBox(true);
      setShowQr(false);
      return;
    }
    setShowQr(true);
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
        <header className="header">
          <img
            src="https://placehold.co/150x40/000000/FFFFFF?text=Delinea"
            alt="Delinea Logo"
            className="delinea-logo"
          />
          <p className="header-subtitle">Securing identities at every interaction</p>
        </header>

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

          <div className="qr-output custom-scrollbar">
            {showQr ? (
              <>
                <p className="url-display">
                  Your URL: <span>{url}</span>
                </p>
                <div className="qr-code" ref={qrRef}>
                  <canvas />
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
