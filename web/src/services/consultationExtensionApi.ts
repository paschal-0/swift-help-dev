"use client";

import { apiRequest } from "./authApi";

/**
 * Asking for, agreeing to and paying for more time on a consultation that is
 * already running.
 *
 * The professional in the call can ask; only whoever is paying can agree. A
 * clinical safety override is the one kind nobody pays for, and it needs a
 * written reason.
 */

export type ConsultationExtensionStatus =
  | "requested"
  | "awaiting_payment"
  | "granted"
  | "declined"
  | "expired"
  | "cancelled";

export type ConsultationExtensionKind =
  | "paid"
  | "clinical_override"
  /** Time a Super Admin added after the clinician ran out. Never charged. */
  | "administrative";

export type ConsultationExtension = {
  id: string;
  consultationId: string;
  requestedMinutes: number;
  status: ConsultationExtensionStatus;
  kind: ConsultationExtensionKind;
  approverType: "patient" | "organization" | null;
  clinicalReason: string | null;
  newEndsAt: string | null;
};

export type ConsultationExtensionQuote = {
  extensionId: string;
  consultationId: string;
  minutes: number;
  amountMinor: number;
  currency: string;
  approver: "patient" | "organization" | null;
};

export type ConsultationExtensionCheckout = {
  provider: "stripe" | "paystack";
  extensionId: string;
  amountMinor: number;
  currency: string;
  authorizationUrl: string;
  reference: string;
};

/** The room is about to close. Pushed to everybody in it. */
export type RoomClosingWarning = {
  consultationId: string;
  minutesRemaining: number;
  closesAt: string;
  extensionOptionsMinutes: number[];
};

export type ExtensionRequestedEvent = {
  consultationId: string;
  extensionId: string;
  minutes: number;
  approver: "patient" | "organization";
};

export type ExtensionGrantedEvent = {
  consultationId: string;
  extensionId: string;
  minutes: number;
  kind: ConsultationExtensionKind;
  endsAt: string | null;
};

export function requestConsultationExtension(
  consultationId: string,
  minutes: number,
) {
  return apiRequest<ConsultationExtension>(
    `/consultations/${consultationId}/extensions`,
    { method: "POST", body: JSON.stringify({ minutes }) },
  );
}

/** What the payer will be asked for, read before they are asked for it. */
export function getConsultationExtensionQuote(extensionId: string) {
  return apiRequest<ConsultationExtensionQuote>(
    `/consultations/extensions/${extensionId}/quote`,
    { method: "GET" },
  );
}

export function approveConsultationExtension(
  extensionId: string,
  provider: "stripe" | "paystack",
) {
  return apiRequest<ConsultationExtensionCheckout>(
    `/payments/consultations/extensions/${extensionId}/approve`,
    { method: "POST", body: JSON.stringify({ provider }) },
  );
}

export function declineConsultationExtension(
  extensionId: string,
  reason?: string,
) {
  return apiRequest<ConsultationExtension>(
    `/consultations/extensions/${extensionId}/decline`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

/**
 * Holding the room open on clinical grounds. Takes effect at once, charges
 * nobody, and will not be accepted without a written reason.
 */
export function takeClinicalOverride(
  consultationId: string,
  minutes: number,
  reason: string,
) {
  return apiRequest<ConsultationExtension>(
    `/consultations/${consultationId}/extensions/clinical-override`,
    { method: "POST", body: JSON.stringify({ minutes, reason }) },
  );
}

/**
 * Money as the payer should read it.
 *
 * Minor units throughout, which is what the API speaks, so nothing is
 * converted twice on the way to the screen.
 */
export function formatExtensionPrice(amountMinor: number, currency: string) {
  const code = (currency || "").toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
    }).format(amountMinor / 100);
  } catch {
    return `${code} ${(amountMinor / 100).toFixed(2)}`;
  }
}
