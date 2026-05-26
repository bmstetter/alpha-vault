import React from "react";
import ErrorTemplate from "@/components/ErrorTemplate";
import errorTemplates from "@/config/errorTemplates.json";

const { title, message, action, actionUrl } = errorTemplates.notFound;

export default function NotFound() {
  return (
    <ErrorTemplate
      title={title}
      message={message}
      action={action}
      actionUrl={actionUrl}
    />
  );
}
