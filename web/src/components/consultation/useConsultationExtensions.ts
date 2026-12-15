"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  approveConsultationExtension,
  declineConsultationExtension,
  getConsultationExtensionQuote,
  requestConsultationExtension,
  takeClinicalOverride,
  type ConsultationExtensionQuote,
  type ExtensionGrantedEvent,
  type ExtensionRequestedEvent,
  type RoomClosingWarning,
} from "@/services/consultationExtensionApi";
import { getApiErrorMessage } from "@/services/authApi";

/**
 * The state of a consultation room running out of time.
 *
 * Both sides of a call listen to the same three events, so this holds what
 * they share: how long is left, whether anybody has asked for more, and what
 * more would cost. What each side may do about it is decided by the server,
 * which refuses a professional trying to agree to their own request. Nothing
 * here is the only thing saying no.
 */

export type ExtensionRole = "professional" | "patient" | "organization";

const ROOM_CLOSING = "consultation.room.closing";
const EXTENSION_REQUESTED = "consultation.extension.requested";
const EXTENSION_GRANTED = "consultation.extension.granted";

export function useConsultationExtensions(options: {
  consultationId: string | null | undefined;
  role: ExtensionRole;
  /** Called when the consultation's end moves, so the page can re-read it. */
  onExtended?: (endsAt: string | null) => void;
}) {
  const { consultationId, role, onExtended } = options;

  const [warning, setWarning] = useState<RoomClosingWarning | null>(null);
  const [pending, setPending] = useState<ExtensionRequestedEvent | null>(null);
  const [quote, setQuote] = useState<ConsultationExtensionQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Held in refs so that attaching to the page's event source is a stable
  // callback. A subscription that changed identity whenever the consultation
  // loaded would tear down and rebuild the connection underneath the call.
  const onExtendedRef = useRef(onExtended);
  onExtendedRef.current = onExtended;
  const consultationIdRef = useRef(consultationId);
  consultationIdRef.current = consultationId;
  const roleRef = useRef(role);
  roleRef.current = role;

  const forThisConsultation = useCallback(
    (id: string) =>
      !consultationIdRef.current || id === consultationIdRef.current,
    [],
  );

  const handleClosing = useCallback(
    (event: MessageEvent) => {
      const data = JSON.parse(event.data as string) as RoomClosingWarning;
      if (!forThisConsultation(data.consultationId)) return;
      setWarning(data);
    },
    [forThisConsultation],
  );

  const handleRequested = useCallback(
    (event: MessageEvent) => {
      const data = JSON.parse(event.data as string) as ExtensionRequestedEvent;
      if (!forThisConsultation(data.consultationId)) return;
      setPending(data);
      setError(null);
      // The payer is told the price before being asked to agree to it, so the
      // figure is on screen with the question rather than after it.
      if (roleRef.current !== "professional") {
        void getConsultationExtensionQuote(data.extensionId)
          .then(setQuote)
          .catch(() => setQuote(null));
      }
    },
    [forThisConsultation],
  );

  const handleGranted = useCallback(
    (event: MessageEvent) => {
      const data = JSON.parse(event.data as string) as ExtensionGrantedEvent;
      if (!forThisConsultation(data.consultationId)) return;
      setPending(null);
      setQuote(null);
      // The end has moved, so the warnings already given were about a time
      // that no longer applies.
      setWarning(null);
      // Only paid time may be described as added. The other two are time
      // the business is carrying, and somebody who has just watched their
      // consultation run over will read "added" as "billed".
      setNotice(
        data.kind === "clinical_override"
          ? `This consultation has been held open for ${data.minutes} more minutes on clinical grounds. Nobody has been charged.`
          : data.kind === "administrative"
            ? `Swift HELP has held this consultation open for ${data.minutes} more minutes. Nobody has been charged.`
            : `${data.minutes} more minutes have been added to this consultation.`,
      );
      onExtendedRef.current?.(data.endsAt);
    },
    [forThisConsultation],
  );

  /** Subscribes to the page's own event source, and tidies up after itself. */
  const attach = useCallback(
    (source: EventSource) => {
      source.addEventListener(ROOM_CLOSING, handleClosing);
      source.addEventListener(EXTENSION_REQUESTED, handleRequested);
      source.addEventListener(EXTENSION_GRANTED, handleGranted);
    },
    [handleClosing, handleRequested, handleGranted],
  );

  const detach = useCallback(
    (source: EventSource | null) => {
      source?.removeEventListener(ROOM_CLOSING, handleClosing);
      source?.removeEventListener(EXTENSION_REQUESTED, handleRequested);
      source?.removeEventListener(EXTENSION_GRANTED, handleGranted);
    },
    [handleClosing, handleRequested, handleGranted],
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  const run = useCallback(async <T,>(action: () => Promise<T>) => {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (cause) {
      setError(getApiErrorMessage(cause));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const askForMore = useCallback(
    async (minutes: number) => {
      if (!consultationId) return null;
      const result = await run(() =>
        requestConsultationExtension(consultationId, minutes),
      );
      if (result) {
        setNotice(
          "Asked for more time. The consultation continues once whoever is paying agrees.",
        );
      }
      return result;
    },
    [consultationId, run],
  );

  const holdOpenOnClinicalGrounds = useCallback(
    async (minutes: number, reason: string) => {
      if (!consultationId) return null;
      return run(() => takeClinicalOverride(consultationId, minutes, reason));
    },
    [consultationId, run],
  );

  /**
   * Agreeing, and going to pay.
   *
   * The server prices it and raises the escrow; this only follows where it
   * sends us. Nothing is charged until that page is completed, so a payer who
   * changes their mind on the way simply does not pay.
   */
  const agreeAndPay = useCallback(
    async (provider: "stripe" | "paystack") => {
      if (!pending) return null;
      const checkout = await run(() =>
        approveConsultationExtension(pending.extensionId, provider),
      );
      if (checkout?.authorizationUrl) {
        window.location.href = checkout.authorizationUrl;
      }
      return checkout;
    },
    [pending, run],
  );

  const decline = useCallback(
    async (reason?: string) => {
      if (!pending) return null;
      const result = await run(() =>
        declineConsultationExtension(pending.extensionId, reason),
      );
      if (result) {
        setPending(null);
        setQuote(null);
      }
      return result;
    },
    [pending, run],
  );

  return useMemo(
    () => ({
      warning,
      pending,
      quote,
      busy,
      error,
      notice,
      attach,
      detach,
      askForMore,
      holdOpenOnClinicalGrounds,
      agreeAndPay,
      decline,
      dismissWarning: () => setWarning(null),
      dismissNotice: () => setNotice(null),
    }),
    [
      warning,
      pending,
      quote,
      busy,
      error,
      notice,
      attach,
      detach,
      askForMore,
      holdOpenOnClinicalGrounds,
      agreeAndPay,
      decline,
    ],
  );
}
