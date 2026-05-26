import "@fortawesome/fontawesome-svg-core/styles.css";
import { config as faConfig } from "@fortawesome/fontawesome-svg-core";
faConfig.autoAddCss = false;

import React from "react"
import "./app.css";
import "@aws-amplify/ui-react/styles.css";
import ClientProviders from "@/components/ClientProviders";

export default function RootLayout({children,}: {children: React.ReactNode;}) {
  return (
    <html lang="en">
      <body>    
        
             <ClientProviders>
                  {children}
            </ClientProviders>
      </body>
    </html>
  );
}