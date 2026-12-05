import React from "react";
import { SchoolAdminShell } from "@/components/school-shell";

export default function SchoolSectionLayout({ children }: { children: React.ReactNode }) {
  return <SchoolAdminShell>{children}</SchoolAdminShell>;
}
