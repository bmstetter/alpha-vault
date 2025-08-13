import "@fortawesome/fontawesome-svg-core/styles.css";
import { config as faConfig } from "@fortawesome/fontawesome-svg-core";
faConfig.autoAddCss = false;

import React from "react"
import { Amplify } from "aws-amplify"
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./app.css";
// import { Authenticator } from "@aws-amplify/ui-react"; mounted in ClientProviders.tsx
import "@aws-amplify/ui-react/styles.css";
import outputs from "@/amplify_outputs.json";
import StagingBar from "@/components/StagingBar";
import TopNavBar from "@/components/TopNavBar";
import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";
import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from "@mui/material-nextjs/v14-appRouter";
import { CssBaseline , Container } from "@mui/material";
import ClientProviders from "@/components/ClientProviders";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({children,}: {children: React.ReactNode;}) {
  return (
    <html lang="en">
      <body>    
        {/* <Authenticator> */}
        <AppRouterCacheProvider options={{ key: "mui" }}>
          <CssBaseline />
            <ClientProviders>
              {/* <Container maxWidth="xl" sx={{ px: { xs: 1.5, sm: 2, md: 3 }, py: { xs: 2, sm: 3 } }}>
              */}
                {/* <StagingBar stagingVersion={1} path={1} release={1.0} lastBuild="07/28/2025" /> */}
                {/* <TopNavBar username="first-intial.last-name" isLoggedIn= {true} /> */}
                <Breadcrumb/>
                  {children}
                <Footer />
            {/* </Container> */}
            </ClientProviders>
          </AppRouterCacheProvider>       
        {/* </Authenticator> */}
      </body>
    </html>
  );
}