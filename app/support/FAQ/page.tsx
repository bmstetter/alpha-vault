import React from "react";
import { Box, Typography } from "@mui/material";

export default function FAQ() {
  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" gutterBottom>
        FAQ
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Frequently asked questions are coming soon.
      </Typography>
    </Box>
  );
}
