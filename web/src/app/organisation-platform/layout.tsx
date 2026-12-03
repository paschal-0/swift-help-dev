"use client";

import type { ReactNode } from "react";
import { OrganisationPlatformShell } from "./components/OrganisationPlatformShell";
import { LegalAcceptancePrompt } from "@/components/legal/LegalAcceptancePrompt";

export default function OrganisationPlatformLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <OrganisationPlatformShell>
      {children}
      {/* Asks for agreement where a document people must accept has been
          published in a new version. Renders nothing the rest of the time,
          which is every time until the Legal Centre has content. */}
      <LegalAcceptancePrompt />
    </OrganisationPlatformShell>
  );
}
