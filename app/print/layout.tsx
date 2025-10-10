import React from "react";

export default function PrintLayout({ children } : {children: React.ReactNode}) {
    return(
        <html lang="en">
        <head>
            <title>Print Page</title>
            <style>{`
             @media print{
            body {
            margin: 0;
            padding: 0;
            font-family: sans-seriff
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