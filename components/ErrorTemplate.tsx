import { Box, Typography, Button } from "@mui/material";
import Link from "next/link";

type Props = {
  title: string;
  message: string;
  action: string;
  actionUrl: string;
};

export default function ErrorTemplate({ title, message, action, actionUrl }: Props) {
  return (
    <Box textAlign="center" mt={8}>
      <Typography variant="h4" gutterBottom>{title}</Typography>

      {/* added `sx={{ mb: 2 }}` for spacing */}
      <Typography variant="body1" sx={{ mb: 2 }}>
        {message}
      </Typography>

      <Button component={Link} href={actionUrl} variant="contained">
        {action}
      </Button>
    </Box>
  );
}
