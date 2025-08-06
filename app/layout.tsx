"use client"

import React from "react"
import { Amplify } from "aws-amplify"
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./app.css";
import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import outputs from "@/amplify_outputs.json";
import StagingBar from "@/components/StagingBar";
import TopNavBar from "@/components/TopNavBar";
import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";
import type { ReactNode } from 'react';
// import { Amplify } from "aws-amplify";
// import amplifyConfig from "@/amplify/configure"; // correct path
// Amplify.configure(amplifyConfig);

const inter = Inter({ subsets: ["latin"] });


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>    
        {/* <Authenticator> */}
        <StagingBar stagingVersion={1} path={1} release={1.0} lastBuild="07/28/2025" />
        <TopNavBar username="first-intial.last-name" isLoggedIn= {true} />
        <Breadcrumb/>
          {children}
        <Footer />
        {/* </Authenticator> */}
      </body>
    </html>
  );
}