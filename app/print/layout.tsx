export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>Print Page</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          body {
            margin: 0;
            padding: 32px;
            font-family: Arial, sans-serif;
            background-color: #fff;
          }

          @media print {
            body {
              padding: 0;
            }

            .no-print {
              display: none;
            }
          }
        `}</style>
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
