import React from "react";
import { Box, Typography } from "@mui/material";

export default function Account() {
  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" gutterBottom>
        User Settings
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Account settings are coming soon.
      </Typography>
    </Box>
  );
}
