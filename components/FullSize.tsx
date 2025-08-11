"use client";

import * as React from "react";
import { Box, type SxProps, type Theme } from "@mui/material";

type Props = { children: React.ReactNode; sx?: SxProps<Theme> };

/**
 * Expands its children to the full viewport width, even inside a MUI <Container/>.
 * Pass padding via `sx` if you want inner gutters.
 */
export default function FullSize({ children, sx }: Props) {
  return (
    <Box sx={{ mx: "calc(-50vw + 50%)", width: "100vw", ...sx }}>
      {children}
    </Box>
  );
}
