"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const breadcrumbMap: Record<string, string> = {
  "": "Dashboard",
  generatenew: "Generate New",
  support: "Support", 
  admin: "Admin",
  account: "User",
  assets: "Asset",
  validate: "Validating",
  managecodes: "My QR Codes",
  edit: "Edit",
  notfound: "Not Found",
  notstarted: "Not Started",
  error: "Error",
  expired: "Expired",
  report: "Report"
};

export default function Breadcrumb() {
  const pathname = usePathname(); // e.g. "/support"

  const segments = pathname.split("/").filter(Boolean); // removes empty segments

  const crumbs = segments.map((segment, index) => {
    const href = "/" + segments.slice(0, index + 1).join("/");
    return {
      label: breadcrumbMap[segment] ?? segment,
      href,
    };
  });

  return (
    <nav className="breadcrumb">
      <Link href="/">Dashboard</Link>
      {crumbs.map((crumb, i) => (
        <span key={i}>
          {" > "}
          <Link href={crumb.href}>{crumb.label}</Link>
        </span>
      ))}
    </nav>
  );
}