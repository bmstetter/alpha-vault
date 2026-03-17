"use client";

import * as React from "react";
import Link from "next/link";
import { Box, Card, CardContent, Typography, Button, Stack } from "@mui/material"; 
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faChartPie, faBriefcase, faHeadset } from "@fortawesome/free-solid-svg-icons";
import ClientProviders from "@/components/ClientProviders";
import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";
import { useAuth } from "@/components/AuthContext";
import TopNavBar from "@/components/TopNavBar";
import StagingBar from "@/components/StagingBar";

const tiles = [
  { title: "New", href: "/generatenew", icon: faPlus },
  { title: "Manage QR Codes", href: "/managecodes", icon: faBriefcase },
  { title: "Report", href: "/report", icon: faChartPie },
  { title: "Support", href: "/support", icon: faHeadset },
];

export default function Dashboard() {
  const { username, isLoggedIn, isAdmin, signOut } = useAuth();
  return (
<>

<StagingBar stagingVersion={1} path={1} release={1.0} lastBuild="02/06/2026" />

      <TopNavBar
        username={username}
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        onLogout={signOut}
      />

  <Breadcrumb/>
<Box sx={{ px: 2, py: 4, display: "flex", justifyContent: "center" }}>
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(2, 1fr)" },
      gap: 2,
      maxWidth: 1000,
      width: "100%",
      alignItems: "stretch",
    }}
  >
    {tiles.map((t) => (
      <Box key={t.title}>
        <Card
          elevation={2}
          sx={{
            height: 170,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            borderRadius: 2,
          }}
        >
          <CardContent sx={{ width: "100%" }}>
            <Stack spacing={1.5} alignItems="center">
              <FontAwesomeIcon icon={t.icon} style={{ fontSize: 28 }} />
              <Typography variant="h6">{t.title}</Typography>
              <Button component={Link} href={t.href} variant="contained" size="small">
                Open
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    ))}
  </Box>
</Box>
<Footer/>
</>
  );
}
