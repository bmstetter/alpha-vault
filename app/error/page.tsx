import React from "react";
import ErrorTemplate from "@/components/ErrorTemplate";

export default function Error() {
  return (
    <ErrorTemplate
      title="Something Went Wrong"
      message="An unexpected error occurred. Please try again later."
      action="Return Home"
      actionUrl="/"
    />
  );
}
