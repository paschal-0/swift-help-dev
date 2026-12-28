"use client";

import {
  API_BASE_URL,
  apiRequest,
  type AuthUser,
  type BackendRole,
} from "./authApi";
import type { CommunicationRoomAccess } from "./communicationApi";
import type { ReferralRewardStatus } from "./referralStatus";

function buildQuery(
  params?: Record<string, string | number | boolean | undefined>,
) {
  if (!params) return "";

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });

  const value = query.toString();
  return value ? `?${value}` : "";
}

export type PatientAppointment = {
  id: string;
  reason: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  startsAt?: string | null;
  endsAt?: string | null;
  mode: string;
  status: "upcoming" | "completed" | "cancelled" | string;
  /**
   * The consultation's own state, which is a different fact from the
   * booking's `status` above and frequently disagrees with it. Null where
   * the booking has produced no consultation yet.
   */
  consultationId?: string | null;
  consultationStatus?: string | null;
  completionConfirmationStatus?: string | null;
  confirmationDueAt?: string | null;
  paymentStatus?: string | null;
  meetingUrl: string | null;
  emailReminderEnabled?: boolean;
  smsReminderEnabled?: boolean;
  shareSummaryWithProvider?: boolean;
  professional?: { id: string; fullName: string } | null;
  professionalAvatarUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultation = {
  id: string;
  appointmentId?: string | null;
  professionalUserId: string;
  patientUserId: string | null;
  patientName: string;
  consultationLabel: string;
  reason: string;
  mode: string;
  locationName?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  placeId?: string | null;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  status:
    | "scheduled"
    | "enroute"
    | "arrived"
    | "in_progress"
    | "ongoing"
    | "ended_unconfirmed"
    | "completed"
    | "missed"
    | "cancelled"
    | string;
  paymentStatus?: string | null;
  completionConfirmationStatus?: string | null;
  rejoinExpiresAt?: string | null;
  confirmationDueAt?: string | null;
  confirmedAt?: string | null;
  confirmedByUserId?: string | null;
  patientConfirmedAt?: string | null;
  patientConfirmedByUserId?: string | null;
  professionalConfirmedAt?: string | null;
  professionalConfirmedByUserId?: string | null;
  disputedAt?: string | null;
  disputedByUserId?: string | null;
  disputeReason?: string | null;
  liveStartedAt?: string | null;
  /** Set while that side's connection has dropped but they have not left. */
  patientReconnectingSince?: string | null;
  professionalReconnectingSince?: string | null;
  liveEndedAt?: string | null;
  billableDurationSeconds?: number;
  professionalLeftAt?: string | null;
  patientLeftAt?: string | null;
  graceExpiresAt?: string | null;
  endReason?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultationRequest = {
  id: string;
  consultationId?: string | null;
  paymentRequired?: boolean;
  professionalUserId: string;
  professionalName?: string | null;
  patientUserId: string | null;
  patientName: string;
  consultationLabel: string;
  urgency: "standard" | "urgent";
  reason: string;
  requestedStartAt: string;
  requestedEndAt: string;
  mode: string;
  durationMinutes: number;
  emailReminderEnabled: boolean;
  smsReminderEnabled: boolean;
  shareSummaryWithProvider: boolean;
  status: "pending" | "accepted" | "declined" | "expired" | "cancelled";
  createdAt: string;
};

export type PatientActivity = {
  id: string;
  activity: string;
  time: string;
  status: string;
};

export type PatientUpdate = {
  id: string;
  title: string;
  body: string;
  date: string;
  type?:
    | "unfinished_consultation"
    | "payment_pending_consultation"
    | "follow_up"
    | "appointment"
    | string;
  consultationId?: string;
  appointmentId?: string;
  actionLabel?: string;
  actionHref?: string;
  actionKind?: "rejoin" | "pay_consultation" | "details" | string;
  paymentStatus?: string | null;
  completionConfirmationStatus?: string | null;
};

export type PaystackConsultationPayment = {
  provider?: "paystack" | "stripe";
  alreadyPaid?: boolean;
  authorizationUrl?: string | null;
  accessCode?: string | null;
  reference?: string | null;
  transactionId?: string;
  consultationId?: string;
  planId?: string;
  planName?: string;
  subscriptionStatus?: string;
  autoRenew?: boolean;
  paymentStatus?: string;
  escrowStatus?: string;
  amount?: number;
  amountMinor?: number;
  currency?: string;
  baseAmount?: number;
  baseCurrency?: string;
  converted?: boolean;
  idempotentReplay?: boolean;
};

/** Currencies Paystack can collect a subscription payment in. */
export const PAYSTACK_SUBSCRIPTION_CURRENCIES = [
  "NGN",
  "USD",
  "GHS",
  "ZAR",
  "KES",
] as const;

export type PaystackSubscriptionCurrency =
  (typeof PAYSTACK_SUBSCRIPTION_CURRENCIES)[number];

export type PatientDashboard = {
  patient: {
    id: string;
    name: string;
    email: string;
  };
  metrics: {
    upcomingAppointments: number;
    recentSymptomChecks: number;
    pendingFollowUps: number;
    lastConsultationAt: string | null;
  };
  appointments: PatientAppointment[];
  consultations: PatientConsultation[];
  activities: PatientActivity[];
  updates: PatientUpdate[];
};

export type PatientProvider = {
  id: string;
  userId: string;
  name: string;
  specialization: string;
  consultationType: string;
  location: string | null;
  /** Residence country of the professional. */
  countryCode?: string | null;
  countryName?: string | null;
  avatarUrl?: string | null;
  verificationStatus: string;
  availability: unknown;
  acceptingBookings?: boolean;
  timezone?: string;
  bookingWindowDays?: number;
  minimumNoticeMinutes?: number;
  defaultSessionDurationMinutes?: number;
  nextAvailableLabel?: string;
  currencyCode?: string;
  videoConsultationRateCents?: number | null;
  inPersonVisitRateCents?: number | null;
  /**
   * This listing is shown higher because the professional pays for the Pro
   * plan. Disclosed rather than applied silently.
   */
  promoted?: boolean;
};

export type PatientProviderAvailability = {
  professionalUserId: string;
  date: string;
  timezone: string;
  durationMinutes: number;
  acceptingBookings?: boolean;
  bookingWindowDays?: number;
  minimumNoticeMinutes?: number;
  currencyCode?: string;
  videoConsultationRateCents?: number | null;
  inPersonVisitRateCents?: number | null;
  slots: Array<{
    startDate?: string;
    endDate?: string;
    startTime: string;
    endTime: string;
    available: boolean;
  }>;
};

export type PatientMedicalRecord = {
  id: string;
  consultationId?: string | null;
  title: string;
  subtitle: string;
  category: string;
  provider: string;
  date: string;
  tab?: "upcoming" | "past";
  mode?: string;
  duration?: string;
  summary?: string;
  status?: string;
  sessionDetails?: string[];
  consultationNotes?: string[];
  prescriptionNotes?: string[];
  prescriptions?: PatientMedicalRecordPrescription[];
  labResults?: PatientMedicalRecordLabResult[];
  files?: PatientMedicalRecordFile[];
  nextSteps?: string[];
  recordings?: PatientMedicalRecordRecording[];
  transcripts?: PatientMedicalRecordTranscript[];
};

export type PatientMedicalRecordPrescription = {
  name: string;
  dosage?: string;
  instructions?: string;
  duration?: string;
};

export type PatientMedicalRecordLabResult = {
  name: string;
  result?: string;
  fileId?: string;
  fileUrl?: string;
  createdAt?: string;
};

export type PatientMedicalRecordFile = {
  fileId?: string;
  name: string;
  url?: string;
  type?: string;
  size?: number;
};

export type PatientMedicalRecordRecording = {
  id: string;
  communicationRoomId: string;
  consultationId: string | null;
  provider: string;
  providerRecordingId: string | null;
  status:
    "requested" | "recording" | "stopped" | "ready" | "failed" | "archived";
  archiveUrl: string | null;
  startedAt: string | null;
  stoppedAt: string | null;
  createdAt?: string;
};

export type PatientMedicalRecordTranscript = {
  id: string;
  communicationRoomId: string;
  consultationId: string | null;
  provider: string;
  providerTranscriptId: string | null;
  status: "requested" | "transcribing" | "ready" | "failed";
  language: string | null;
  text: string | null;
  segments: Array<Record<string, unknown>>;
  createdAt?: string;
};

export type PatientMedicalRecordPayload = {
  consultationId?: string;
  title: string;
  category?: string;
  providerName?: string;
  recordDate?: string;
  mode?: string;
  duration?: string;
  summary?: string;
  sessionDetails?: string[];
  consultationNotes?: string[];
  prescriptions?: PatientMedicalRecordPrescription[];
  labResults?: PatientMedicalRecordLabResult[];
  files?: PatientMedicalRecordFile[];
  nextSteps?: string[];
  status?: string;
};

export type PatientMedicalRecordsSummary = {
  totalRecords: number;
  consultations: number;
  symptomChecks: number;
  upcomingCare: number;
  latestRecordAt: string | null;
};

export type PatientMedicalRecordsRecommendation = {
  headline?: string;
  description?: string;
  whyRecommended?: string;
  symptomSummary?: {
    primarySymptom?: string;
    duration?: string;
    severity?: string;
    associatedSymptoms?: string;
  };
  urgencyLevel?: "self_care" | "routine" | "soon" | "urgent" | "emergency";
  possibleCauses?: string[];
  redFlags?: string[];
  recommendedCareType?: string;
  recommendedCareDescription?: string;
  selfCareAdvice?: string[];
  followUpWindow?: string;
  shouldBookConsultation?: boolean;
  providerRoleRecommendation?: {
    recommendedCategory?: "general" | "specialist";
    recommendedRoleId?: string;
    recommendedRoleLabel?: string;
    reason?: string;
    urgency?: "self_care" | "routine" | "soon" | "urgent" | "emergency";
  } | null;
  disclaimer?: string;
  aiGenerated?: boolean;
  generatedAt?: string;
  safetyOverride?: boolean;
};

export type PatientSymptomCheck = {
  id: string;
  patientUserId: string;
  title: string;
  symptoms: Record<string, unknown>;
  answers: Record<string, unknown>;
  recommendation: Record<string, unknown>;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type PatientAiAssistantSession = {
  id: string;
  patientUserId: string;
  title: string;
  status: "active" | "triage_ready" | "completed" | string;
  collected: Record<string, unknown>;
  recommendation: Record<string, unknown>;
  symptomCheckId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientAiAssistantMessage = {
  id: string;
  sessionId: string;
  patientUserId: string;
  sender: "assistant" | "patient" | "system" | string;
  body: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type PatientAiAssistantMessageResponse = {
  session: PatientAiAssistantSession;
  message: PatientAiAssistantMessage;
  quickReplies: string[];
  readyForTriage: boolean;
  safetyEscalation: boolean;
  recommendation: {
    symptomCheck: PatientSymptomCheck;
    recommendation: PatientMedicalRecordsRecommendation;
  } | null;
};

export type PatientMedicalRecordsRecommendationSource = {
  recommendation: PatientMedicalRecordsRecommendation;
  source: {
    symptomCheckId: string;
    title: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    source: string;
    aiAssistantSessionId: string | null;
  } | null;
};

export type PatientReferralSummary = {
  referralCode: string;
  referralLink: string;
  totalReferred: number;
  patientReferrals: number;
  professionalReferrals: number;
  organizationReferrals: number;
  totalEarned: number;
  availableBalance: number;
  pendingBalance: number;
  currency: string;
  /**
   * How many of this partner's rewards were earned in another currency,
   * and so are not in the totals above. They are counted, never converted:
   * the business was clear that a Nigerian figure is not a British one at
   * today's rate.
   */
  otherCurrencyRewards?: number;
  recentReferrals: Array<{
    id: string;
    name: string;
    email: string;
    role: BackendRole;
    joinedAt: string;
    amountCents: number;
    currency: string;
    status: "completed" | "pending";
    /** The real state of the reward, of the ten the programme tracks. */
    rewardStatus?: ReferralRewardStatus;
    /** What this referral would be worth if it ran to the ceiling. */
    maxPotentialCents?: number;
  }>;
  tiers?: PatientReferralTier[];
};

export type PatientReferralTier = {
  id: string;
  level: number;
  badge: string;
  title: string;
  description: string;
  threshold: number;
  regionCode?: string;
  currency?: string;
  rewards: {
    organizationAmountCents: number;
    professionalAmountCents: number;
    patientAmountCents: number;
  };
  active: boolean;
  progressValue: number;
  progressLabel: string;
};

export type PatientReferralPayoutMethod = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumberLast4: string;
  bankCode: string | null;
  currency: string;
  providerRecipientCode: string | null;
  verifiedAt: string | null;
  defaultMethod: boolean;
};

export type PatientReferralWallet = {
  summary: PatientReferralSummary;
  payoutMethods: PatientReferralPayoutMethod[];
  payouts: Array<{
    id: string;
    payoutMethodId: string;
    amountCents: number;
    currency: string;
    status: string;
    createdAt: string;
  }>;
};

export type PatientReferralPerson = {
  id: string;
  name: string;
  email: string;
  role: BackendRole;
  referralCode: string;
  joinedAt: string;
  amountCents: number;
  currency: string;
  status: "completed" | "pending";
  rewardStatus?: ReferralRewardStatus;
  maxPotentialCents?: number;
};

export type PatientNotification = {
  id: string;
  patientUserId?: string;
  type: string;
  title: string;
  message: string | null;
  appointmentId?: string | null;
  consultationId?: string | null;
  metadata?: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
};

export type PatientProfileResponse = {
  account: AuthUser;
  profile: Record<string, unknown>;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  recentActivities?: Array<{
    id: string;
    activity: string;
    dateTime: string;
    status: string;
  }>;
};

export type PatientConsultationMessage = {
  id: string;
  consultationId: string;
  senderUserId: string;
  senderType: "patient" | "provider" | "system" | string;
  body: string;
  attachments: Array<{
    name: string;
    url?: string;
    type?: string;
    size?: number;
  }>;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultationPresence = {
  id: string;
  consultationId: string;
  userId: string;
  role: string;
  online: boolean;
  cameraEnabled: boolean;
  microphoneEnabled: boolean;
  inCall: boolean;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultationIntake = {
  id: string;
  consultationId: string | null;
  requestId: string | null;
  patientUserId: string;
  symptoms: Record<string, unknown>;
  answers: Record<string, unknown>;
  recommendation: Record<string, unknown>;
  patientNotes: string | null;
  aiSummary: string | null;
  status: "draft" | "submitted" | string;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultationAiDocument = {
  id: string;
  consultationId: string;
  professionalUserId: string;
  patientUserId: string | null;
  transcript: string | null;
  clinicalSummary: string | null;
  soapNote: {
    subjective?: string;
    objective?: string;
    assessment?: string;
    plan?: string;
  };
  patientSummary: string | null;
  followUpActions: string[];
  redFlags: string[];
  status: "draft" | "reviewed" | "archived" | string;
  generatedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PatientConsultationRoom = {
  consultation: PatientConsultation;
  provider: {
    id: string;
    name: string;
    email: string;
    specialization?: string | null;
  } | null;
  messages: PatientConsultationMessage[];
  presence: PatientConsultationPresence[];
  intake: PatientConsultationIntake | null;
  aiDocument: PatientConsultationAiDocument | null;
  room: {
    id: string;
    meetingUrl: string | null;
    token: string | null;
    provider?: "daily" | string;
    roomName?: string;
  };
};

export function getPatientDashboard() {
  return apiRequest<PatientDashboard>("/patient/dashboard", {
    method: "GET",
    cache: "no-store",
  });
}

export function getPatientProfile() {
  return apiRequest<PatientProfileResponse>("/profile/me", { method: "GET" });
}

export function updatePatientAccount(payload: {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
}) {
  return apiRequest<AuthUser>("/profile/account", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listPatientAppointments() {
  return apiRequest<PatientAppointment[]>("/patient/appointments", {
    method: "GET",
  });
}

/** What a patient holds in Swift HELP credit, and how it got there. */
export type PatientRefundCredit = {
  balanceMinor: number;
  currency: string;
  entries: Array<{
    id: string;
    amountMinor: number;
    direction: "credit" | "debit";
    currency: string;
    type: string | null;
    referenceType: string | null;
    referenceId: string | null;
    createdAt: string;
  }>;
};

export function getPatientRefundCredit() {
  return apiRequest<PatientRefundCredit>("/patient/wallet", { method: "GET" });
}

/**
 * Whether credit could pay for this consultation.
 *
 * `covers` is the whole question. Credit pays for a consultation outright or
 * not at all, so there is no part-payment to offer.
 */
export type ConsultationCreditOffer = {
  balanceMinor: number;
  currency: string;
  feeMinor: number;
  covers: boolean;
};

export function getConsultationCreditOffer(consultationId: string) {
  return apiRequest<ConsultationCreditOffer>(
    `/payments/consultations/${encodeURIComponent(consultationId)}/credit`,
    { method: "GET" },
  );
}

export function payConsultationWithCredit(consultationId: string) {
  return apiRequest<{
    paidFromCredit?: boolean;
    alreadyPaid?: boolean;
    status?: string;
  }>(
    `/payments/consultations/${encodeURIComponent(consultationId)}/pay-with-credit`,
    { method: "POST" },
  );
}

export function getPatientAppointment(appointmentId: string) {
  return apiRequest<PatientAppointment>(
    `/patient/appointments/${encodeURIComponent(appointmentId)}`,
    { method: "GET" },
  );
}

export function cancelPatientAppointment(
  appointmentId: string,
  options: {
    reason?: string;
    /** Omitted means back the way it was paid, which is the safe default. */
    refundDestination?: "original" | "credit";
  } = {},
) {
  // A DELETE carries no body through most clients, so both travel in the
  // query string.
  const query = new URLSearchParams();
  if (options.reason) query.set("reason", options.reason);
  if (options.refundDestination) {
    query.set("refundDestination", options.refundDestination);
  }
  const suffix = query.size > 0 ? `?${query.toString()}` : "";

  return apiRequest<PatientAppointment>(
    `/patient/appointments/${encodeURIComponent(appointmentId)}${suffix}`,
    { method: "DELETE" },
  );
}

export function reschedulePatientAppointment(
  appointmentId: string,
  payload: {
    scheduledDate: string;
    startTime: string;
    endTime: string;
  },
) {
  return apiRequest<PatientAppointment>(
    `/patient/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function createPatientAppointment(payload: {
  professionalId: string;
  reason: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  meetingMode?: string;
  emailReminderEnabled?: boolean;
  smsReminderEnabled?: boolean;
  shareSummaryWithProvider?: boolean;
  /**
   * The assessment this booking came from, where it came from one.
   *
   * Sent so the AI that produced the recommendation is costed against the
   * consultation it led to rather than counted as a session that never
   * converted. Absent on a booking made without an assessment.
   */
  symptomCheckId?: string;
  aiAssistantSessionId?: string;
}) {
  return apiRequest<PatientAppointment>("/patient/appointments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createPatientConsultationRequest(payload: {
  professionalUserId: string;
  /**
   * The assessment this request came from, where it came from one.
   *
   * Sent so the AI that produced the recommendation is costed against the
   * consultation this becomes, rather than counted for ever as a session
   * that never converted.
   */
  symptomCheckId?: string;
  aiAssistantSessionId?: string;
  consultationLabel: string;
  urgency?: "standard" | "urgent";
  reason: string;
  requestedStartAt: string;
  requestedEndAt: string;
  mode?: string;
  locationName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  placeId?: string;
  durationMinutes?: number;
  patientNote?: string;
  emailReminderEnabled?: boolean;
  smsReminderEnabled?: boolean;
  shareSummaryWithProvider?: boolean;
}) {
  return apiRequest<PatientConsultationRequest>(
    "/patient/consultation-requests",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function listPatientConsultationRequests() {
  return apiRequest<PatientConsultationRequest[]>(
    "/patient/consultation-requests",
    {
      method: "GET",
    },
  );
}

export function cancelPatientConsultationRequest(
  requestId: string,
  reason: string,
) {
  return apiRequest<PatientConsultationRequest>(
    `/patient/consultation-requests/${encodeURIComponent(requestId)}/cancel`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    },
  );
}

export function updatePatientAppointmentReminders(
  appointmentId: string,
  payload: {
    emailReminderEnabled?: boolean;
    smsReminderEnabled?: boolean;
    shareSummaryWithProvider?: boolean;
  },
) {
  return apiRequest<PatientAppointment>(
    `/patient/appointments/${encodeURIComponent(appointmentId)}/reminders`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function updatePatientNotificationPreferences(payload: {
  email?: boolean;
  sms?: boolean;
  push?: boolean;
  reminders?: boolean;
  updates?: boolean;
  payments?: boolean;
  promotions?: boolean;
}) {
  return apiRequest<Record<string, unknown>>("/profile/notifications", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function updatePatientSecurityPreferences(payload: {
  twoFactor?: boolean;
  shareData?: boolean;
  medicalHistory?: boolean;
  aiRecommendations?: boolean;
}) {
  return apiRequest<Record<string, unknown>>("/profile/security", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function updatePatientPassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiRequest<{ message: string }>("/profile/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getPatientSubscription() {
  return apiRequest<{ autoRenew: boolean; status: string }>(
    "/profile/subscriptions",
    {
      method: "GET",
    },
  );
}

export type PatientBilling = {
  subscription: { autoRenew: boolean; status: string };
  currentPlan: {
    id: string;
    name: string;
    tier: string;
    priceLabel: string;
    monthlyPrice: number;
    yearlyPrice: number;
    currency: string;
    features: string[];
  } | null;
  availablePlans: Array<{
    id: string;
    name: string;
    tier: string;
    priceLabel: string;
    monthlyPrice: number;
    yearlyPrice: number;
    currency: string;
    features: string[];
    isPopular: boolean;
  }>;
  paymentMethods: Array<{
    id: string;
    brand: string;
    last4: string;
    isDefault: boolean;
  }>;
  billingHistory: Array<{
    id: string;
    transactionId: string;
    date: string;
    amount: number;
    currency: string;
    plan: string;
    status: string;
    paymentMethod: string | null;
  }>;
};

export function getPatientBilling() {
  return apiRequest<PatientBilling>("/profile/billing", {
    method: "GET",
  });
}

export function updatePatientSubscriptionAutoRenew(enabled: boolean) {
  return apiRequest<Record<string, unknown>>(
    "/profile/subscriptions/auto-renew",
    {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    },
  );
}

export function listPatientConsultations(params?: {
  from?: string;
  to?: string;
}) {
  return apiRequest<PatientConsultation[]>(
    `/patient/consultations${buildQuery(params)}`,
    {
      method: "GET",
    },
  );
}

export function getPatientConsultation(consultationId: string) {
  return apiRequest<PatientConsultation>(
    `/patient/consultations/${encodeURIComponent(consultationId)}`,
    { method: "GET" },
  );
}

export function listPatientProviders(params?: {
  search?: string;
  specialization?: string;
  providerCategory?: string;
  providerRoleId?: string;
  consultationType?: string;
  /** Country code or country name to filter professionals by residence. */
  country?: string;
}) {
  return apiRequest<PatientProvider[]>(
    `/patient/providers${buildQuery(params)}`,
    {
      method: "GET",
    },
  );
}

export type PatientProviderCategory = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
};

export type PatientProviderRole = {
  id: string;
  categoryId: string;
  name: string;
  bookingLabel: string;
  description: string;
  searchKeywords: string[];
  requiredCertificates: string[];
  verificationRequired: boolean;
  isActive: boolean;
};

export type PatientProviderRolesConfig = {
  categories: PatientProviderCategory[];
  roles: PatientProviderRole[];
};

export function listPatientProviderRoles() {
  return apiRequest<PatientProviderRolesConfig>("/patient/providers/roles", {
    method: "GET",
  });
}

export function getPatientProviderAvailability(
  professionalUserId: string,
  date: string,
) {
  return apiRequest<PatientProviderAvailability>(
    `/patient/providers/${encodeURIComponent(professionalUserId)}/availability?date=${encodeURIComponent(date)}`,
    { method: "GET" },
  );
}

export function listPatientMedicalRecords(params?: {
  tab?: "upcoming" | "past";
  search?: string;
}) {
  return apiRequest<PatientMedicalRecord[]>(
    `/patient/medical-records${buildQuery(params)}`,
    { method: "GET" },
  );
}

export function getPatientMedicalRecordsSummary() {
  return apiRequest<PatientMedicalRecordsSummary>(
    "/patient/medical-records/summary",
    {
      method: "GET",
    },
  );
}

export function getPatientMedicalRecord(recordId: string) {
  return apiRequest<PatientMedicalRecord>(
    `/patient/medical-records/${encodeURIComponent(recordId)}`,
    { method: "GET" },
  );
}

export function createPatientMedicalRecord(
  payload: PatientMedicalRecordPayload,
) {
  return apiRequest<PatientMedicalRecord>("/patient/medical-records", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updatePatientMedicalRecord(
  recordId: string,
  payload: PatientMedicalRecordPayload,
) {
  return apiRequest<PatientMedicalRecord>(
    `/patient/medical-records/${encodeURIComponent(recordId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function getPatientMedicalRecordsRecommendation() {
  return apiRequest<PatientMedicalRecordsRecommendation>(
    "/patient/medical-records/recommendation",
    {
      method: "GET",
    },
  );
}

export function getPatientMedicalRecordsRecommendationSource() {
  return apiRequest<PatientMedicalRecordsRecommendationSource>(
    "/patient/medical-records/recommendation/source",
    { method: "GET" },
  );
}

export function createPatientSymptomCheck(payload: {
  title?: string;
  symptoms: Record<string, unknown>;
  answers?: Record<string, unknown>;
  recommendation?: Record<string, unknown>;
}) {
  return apiRequest<PatientSymptomCheck>("/patient/symptom-checks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function startPatientAiAssistantSession(payload?: { message?: string }) {
  return apiRequest<
    PatientAiAssistantSession | PatientAiAssistantMessageResponse
  >("/patient/ai-assistant/sessions", {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export function listPatientAiAssistantSessions() {
  return apiRequest<PatientAiAssistantSession[]>(
    "/patient/ai-assistant/sessions",
    {
      method: "GET",
    },
  );
}

export function sendPatientAiAssistantMessage(payload: {
  sessionId?: string;
  message: string;
}) {
  return apiRequest<PatientAiAssistantMessageResponse>(
    "/patient/ai-assistant/messages",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function listPatientAiAssistantMessages(sessionId: string) {
  return apiRequest<PatientAiAssistantMessage[]>(
    `/patient/ai-assistant/sessions/${encodeURIComponent(sessionId)}/messages`,
    { method: "GET" },
  );
}

export function listPatientSymptomChecks(params?: {
  status?: string;
  search?: string;
}) {
  return apiRequest<PatientSymptomCheck[]>(
    `/patient/symptom-checks${buildQuery(params)}`,
    { method: "GET" },
  );
}

export function getPatientReferrals(country?: string) {
  return apiRequest<PatientReferralSummary>(
    `/patient/referrals${buildQuery({ country })}`,
    {
      method: "GET",
    },
  );
}

export function getPatientReferralTiers(country?: string) {
  return apiRequest<PatientReferralTier[]>(
    `/patient/referrals/tiers${buildQuery({ country })}`,
    {
      method: "GET",
    },
  );
}

export function getPatientReferralWallet(country?: string) {
  return apiRequest<PatientReferralWallet>(
    `/patient/referrals/wallet${buildQuery({ country })}`,
    {
      method: "GET",
    },
  );
}

export function createPatientReferralPayoutMethod(payload: {
  bankName: string;
  accountName: string;
  accountNumber: string;
  bankCode: string;
  currency: string;
  defaultMethod?: boolean;
}) {
  return apiRequest<PatientReferralPayoutMethod>(
    "/patient/referrals/wallet/payout-methods",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function requestPatientReferralWithdrawal(payload: {
  payoutMethodId: string;
  amountCents: number;
  password: string;
}) {
  return apiRequest<{ id: string; status: string }>(
    "/patient/referrals/wallet/withdrawals",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function getPatientPaystackBanks(currency = "NGN") {
  return apiRequest<
    Array<{ id: number | null; name: string; code: string; currency: string }>
  >(`/payments/paystack/banks?currency=${encodeURIComponent(currency)}`, {
    method: "GET",
  });
}

export function listPatientReferralPeople(params?: {
  role?: BackendRole;
  search?: string;
  country?: string;
}) {
  return apiRequest<PatientReferralPerson[]>(
    `/patient/referrals/people${buildQuery(params)}`,
    { method: "GET" },
  );
}

export function getPatientConsultationRoom(consultationId: string) {
  return apiRequest<PatientConsultationRoom>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/room`,
    { method: "GET" },
  );
}

export function getPatientConsultationIntake(consultationId: string) {
  return apiRequest<PatientConsultationIntake>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/intake`,
    { method: "GET" },
  );
}

export function upsertPatientConsultationIntake(
  consultationId: string,
  payload: {
    symptoms?: Record<string, unknown>;
    answers?: Record<string, unknown>;
    patientNotes?: string;
    submit?: boolean;
  },
) {
  return apiRequest<PatientConsultationIntake>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/intake`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function joinPatientConsultation(consultationId: string) {
  return apiRequest<CommunicationRoomAccess>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/join`,
    { method: "POST" },
  );
}

export function rejoinPatientConsultation(consultationId: string) {
  return apiRequest<CommunicationRoomAccess>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/rejoin`,
    { method: "POST" },
  );
}

export function initializePaystackConsultationPayment(consultationId: string) {
  return apiRequest<PaystackConsultationPayment>(
    "/payments/paystack/initialize",
    {
      method: "POST",
      body: JSON.stringify({ consultationId }),
    },
  );
}

export function initializePaystackSubscriptionPayment(payload: {
  planId: string;
  billingEmail: string;
  billingName: string;
  autoRenew?: boolean;
  currency?: string;
  /**
   * Send the same key when retrying a failed submission so the backend reuses
   * the pending checkout instead of starting a second payment.
   */
  idempotencyKey?: string;
}) {
  return apiRequest<PaystackConsultationPayment>(
    "/payments/paystack/subscriptions/initialize",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function verifyPaystackConsultationPayment(reference: string) {
  return apiRequest<PaystackConsultationPayment>("/payments/paystack/verify", {
    method: "POST",
    body: JSON.stringify({ reference }),
  });
}

export function verifyStripePayment(sessionId: string) {
  return apiRequest<PaystackConsultationPayment>("/payments/stripe/verify", {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
}

export function verifyPaystackSubscriptionPayment(reference: string) {
  return apiRequest<PaystackConsultationPayment>(
    "/payments/paystack/subscriptions/verify",
    {
      method: "POST",
      body: JSON.stringify({ reference }),
    },
  );
}

export function completePatientConsultation(consultationId: string) {
  return confirmPatientConsultationComplete(consultationId);
}

export function confirmPatientConsultationComplete(consultationId: string) {
  return apiRequest<PatientConsultation>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/confirm-complete`,
    { method: "POST" },
  );
}

export function disputePatientConsultationCompletion(
  consultationId: string,
  payload: { reason?: string },
) {
  return apiRequest<PatientConsultation>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/dispute`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function cancelPatientConsultation(
  consultationId: string,
  reason: string,
) {
  return apiRequest<PatientConsultation>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/cancel`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

export function ratePatientConsultation(
  consultationId: string,
  payload: {
    rating: number;
    comment?: string;
  },
) {
  return apiRequest<unknown>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/rate`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function listPatientConsultationMessages(consultationId: string) {
  return apiRequest<PatientConsultationMessage[]>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/messages`,
    { method: "GET" },
  );
}

export function sendPatientConsultationMessage(
  consultationId: string,
  payload: {
    body: string;
    attachments?: PatientConsultationMessage["attachments"];
  },
) {
  return apiRequest<PatientConsultationMessage>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function updatePatientConsultationPresence(
  consultationId: string,
  payload: {
    online?: boolean;
    cameraEnabled?: boolean;
    microphoneEnabled?: boolean;
    inCall?: boolean;
    /** Tells a dropped connection apart from somebody leaving. */
    state?: "connected" | "reconnecting" | "left";
  },
) {
  return apiRequest<PatientConsultationPresence>(
    `/patient/consultations/${encodeURIComponent(consultationId)}/presence`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function leavePatientConsultation(consultationId: string) {
  return apiRequest<{
    consultation: PatientConsultation;
    presence: PatientConsultationPresence;
    message: string;
  }>(`/patient/consultations/${encodeURIComponent(consultationId)}/leave`, {
    method: "POST",
  });
}

export function getPatientLiveUrl() {
  return `${API_BASE_URL}/patient/live`;
}

export function listPatientNotifications(params?: {
  unreadOnly?: boolean;
  limit?: number;
}) {
  return apiRequest<PatientNotification[]>(
    `/patient/notifications${buildQuery(params)}`,
    { method: "GET" },
  );
}

export function markPatientNotificationRead(notificationId: string) {
  return apiRequest<PatientNotification>(
    `/patient/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "PATCH" },
  );
}

export function formatPatientMoney(amountCents: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountCents / 100);
}
