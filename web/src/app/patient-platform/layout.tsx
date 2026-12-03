"use client";

import type { ReactNode } from "react";
import { ConsultationCallHost } from "@/components/consultation/ConsultationCallHost";
import { PatientPlatformShell } from "./components/PatientPlatformShell";
import { LegalAcceptancePrompt } from "@/components/legal/LegalAcceptancePrompt";

export default function PatientPlatformLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PatientPlatformShell>
      {children}
      {/* Above the router, so navigating does not unmount the call. */}
      <ConsultationCallHost />
      {/* Asks for agreement where a document people must accept has been
          published in a new version. Renders nothing the rest of the time,
          which is every time until the Legal Centre has content. */}
      <LegalAcceptancePrompt />
    </PatientPlatformShell>
  );
}
