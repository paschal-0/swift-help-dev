"use client";

import { apiRequest, type AuthUser } from "./authApi";
import type { ReferralRewardStatus } from "./referralStatus";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:5000";

export type OrganizationShiftStatus =
  | "draft"
  | "awaiting_funding"
  | "open"
  | "partially_filled"
  | "filled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired";

export type OrganizationShift = {
  id: string;
  shiftCode: string;
  organizationUserId: string | null;
  organizationName: string;
  department: string | null;
  role: string;
  facilityName: string;
  address: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  placeId: string | null;
  startsAt: string;
  endsAt: string;
  payAmountCents: number;
  payRateCents?: number;
  payUnit?: "hour";
  durationHours?: number;
  payPerProfessionalCents?: number;
  currency: string;
  requiredSlots: number;
  acceptedSlots: number;
  completedSlots: number;
  missedSlots: number;
  openSlots: number;
  fundedAmountCents: number;
  releasedAmountCents: number;
  remainingAmountCents: number;
  platformFeeCents: number;
  paymentStatus:
    | "unpaid"
    | "pending"
    | "funded"
    | "postpaid"
    | "invoiced"
    | "paid"
    | "released"
    | "refunded"
    | "past_due";
  priority: "normal" | "urgent";
  notes: string | null;
  status: OrganizationShiftStatus;
  publishedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancellationPenaltyCents: number;
  createdAt: string;
  updatedAt: string;
};

export type OrganizationAssignmentStatus =
  | "accepted"
  | "enroute"
  | "arrived"
  | "checked_in"
  | "started"
  | "completed"
  | "missed"
  | "cancelled";

export type OrganizationProfessional = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  role: string;
  department: string;
  shiftsCompleted: number;
  rating: number;
  verificationStatus: string;
  status: "Available" | "On shift" | "On leave" | "Off duty" | string;
  avatarUrl?: string | null;
  profile?: Record<string, unknown> | null;
  availability?: unknown;
};

export type OrganizationTeamMember = {
  id: string;
  userId: string | null;
  name: string;
  email: string | null;
  role: "admin" | "staff" | "professional" | string;
  accountRole: string | null;
  status: "pending" | "accepted" | "revoked" | "expired" | string;
  callable: boolean;
  source: "owner" | "invite" | string;
  acceptedAt?: string | null;
  createdAt?: string;
};

export type OrganizationAssignment = {
  id: string;
  offerId: string;
  professionalUserId: string;
  professional?: OrganizationProfessional | null;
  status: OrganizationAssignmentStatus;
  enrouteAt: string | null;
  arrivedAt: string | null;
  checkedInAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  missedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  lateCancellationPenaltyCents: number;
  createdAt: string;
  updatedAt: string;
};

export type OrganizationShiftUpdate = {
  id: string;
  shiftId: string;
  shiftOfferId?: string;
  actorUserId: string | null;
  type: string;
  title: string;
  message?: string | null;
  description?: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type OrganizationShiftMessage = {
  id: string;
  shiftOfferId: string;
  organizationUserId: string;
  professionalUserId: string | null;
  senderUserId: string | null;
  senderType: "organization" | "professional" | "system";
  body: string | null;
  attachments: Array<{
    name: string;
    url: string;
    type?: string;
    size?: number;
  }>;
  readByOrganization: boolean;
  readByProfessional: boolean;
  deliveredToOrganizationAt: string | null;
  deliveredToProfessionalAt: string | null;
  readByOrganizationAt: string | null;
  readByProfessionalAt: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  deletedByUserId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type OrganizationBilling = {
  id: string;
  shiftId: string | null;
  type: string;
  amountCents: number;
  currency: string;
  status: string;
  paymentReference: string | null;
  reference?: string | null;
  description: string | null;
  /**
   * A weekly invoice, split the way an organisation is entitled to read it:
   * what went to professionals, and the service fee charged on top. Absent on
   * rows that are not weekly invoices, such as a cancellation penalty.
   */
  staffingPayCents?: number;
  serviceFeeCents?: number;
  invoiceUrl?: string | null;
  invoicePdf?: string | null;
  createdAt: string;
};

export type OrganizationDashboard = {
  user?: AuthUser;
  metrics: {
    activeShifts: number;
    unfilledShifts: number;
    availableStaff: number;
    pendingResponses: number;
  };
  todayShifts: OrganizationShift[];
  staffAvailability: {
    availableNow: number;
    onShift: number;
    offDuty: number;
    onLeave: number;
  };
  recentResponses: Array<{
    id: string;
    staff: string;
    action: "accepted" | "declined" | string;
    shiftId: string;
    ago: string;
  }>;
  attentionItems: Array<{
    id: string;
    title: string;
    tags: string[];
    type?: string;
    shiftId?: string | null;
    primaryLabel?: string;
    secondaryLabel?: string;
    primaryHref?: string;
    secondaryHref?: string;
  }>;
};

export type OrganizationShiftList = {
  summary: {
    totalShifts?: number;
    completedShifts?: number;
    missedShifts?: number;
    attendanceRate: number;
  };
  shifts: OrganizationShift[];
};

export type OrganizationShiftDetail = {
  shift: OrganizationShift;
  assignments: OrganizationAssignment[];
  updates: OrganizationShiftUpdate[];
  messages: OrganizationShiftMessage[];
  billings: OrganizationBilling[];
  finance: {
    funded: number;
    released: number;
    remaining: number;
    platformFee: number;
    currency: string;
  };
};

export type OrganizationReports = {
  summary: {
    totalShiftsPosted: number;
    shiftsFilled: number;
    totalHoursWorked: number;
    totalAmountPaid?: number;
    totalAmountPaidCents?: number;
    currency?: string;
  };
  shiftActivity: Array<Record<string, unknown>>;
  fillRate: Record<string, unknown>;
  topProfessionals: Array<Record<string, unknown>>;
  activeDepartments: Array<Record<string, unknown>>;
  cancellationInsights: {
    cancelledShifts: number;
    noShowRate: string;
    lateCheckIns: number;
  };
  paymentReports: Array<Record<string, unknown>>;
  departmentBreakdown: Array<Record<string, unknown>>;
};

export type OrganizationAttendanceRow = {
  id: string;
  professional?: string;
  staff?: string;
  role: string;
  department: string;
  shiftId: string;
  shiftOfferId?: string;
  professionalUserId?: string;
  date?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  checkIn?: string | null;
  checkInTime?: string | null;
  checkOut?: string | null;
  checkOutTime?: string | null;
  status: string;
  avatarSrc?: string | null;
};

export type OrganizationShiftOptions = {
  departments: string[];
  roles: string[];
  currency: string;
  defaultShiftDuration: string;
  timeZone: string;
  operatingHours:
    | Record<
        string,
        {
          enabled: boolean;
          from: string;
          to: string;
        }
      >
    | null;
  staffAvailability: {
    availableNow: number;
    onShift: number;
    offDuty: number;
    onLeave: number;
  };
};

export type OrganizationSettings = {
  account: AuthUser | null;
  profile: unknown;
  preferences: Record<string, unknown>;
  notificationPreferences: Record<string, unknown>;
  securityPreferences: Record<string, unknown>;
  billing: {
    currentPlan: {
      id: string;
      name: string;
      /** Null where no plan is priced in this organisation's currency. */
      priceLabel: string | null;
      status: string;
    } | null;
    paymentMethods: Array<{
      id: string;
      brand: string;
      last4: string;
      isDefault: boolean;
    }>;
    billingHistory: OrganizationBilling[];
    credit?: OrganizationBillingCredit;
  };
};

export type OrganizationBillingCredit = {
  account: {
    id: string;
    plan: string;
    subscriptionStatus: string;
    shiftPostingStatus: string;
    weeklyCreditLimitCents: number;
    currency: string;
    gracePeriodEndsAt: string | null;
    failedPaymentCount: number;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  };
  currentWeek: {
    periodStart: string;
    periodEnd: string;
    creditLimitCents: number;
    usedCents: number;
    reservedCents: number;
    completedCents: number;
    remainingCents: number | null;
    currency: string;
  };
  outstandingInvoices: Array<Record<string, unknown>>;
  canPostShifts: boolean;
  statusReason: string | null;
};

export type OrganizationNotification = {
  id: string;
  organizationUserId: string;
  type: string;
  title: string;
  message: string;
  shiftOfferId: string | null;
  actorUserId: string | null;
  metadata: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
  updatedAt: string;
};

export type OrganizationReferralRecord = {
  id: string;
  name: string;
  email: string;
  initials: string;
  type: string;
  joinedAt: string;
  amountCents: number;
  currency: string;
  status: string;
  /** The real state of the reward, of the ten the programme tracks. */
  rewardStatus?: ReferralRewardStatus;
  /** What this referral would be worth if it ran to the ceiling. */
  maxPotentialCents?: number;
};

export type OrganizationReferralTier = {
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

export type OrganizationReferrals = {
  referralCode: string;
  referralShareUrl: string;
  metrics: {
    totalReferrals: number;
    organizationsReferred: number;
    professionalsReferred: number;
    patientsReferred: number;
    totalEarnings: number;
    pendingEarnings: number;
    currency: string;
  };
  records: OrganizationReferralRecord[];
  tiers?: OrganizationReferralTier[];
};

function buildQuery(params?: Record<string, string | number | boolean | undefined>) {
  if (!params) {
    return "";
  }

  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const value = query.toString();
  return value ? `?${value}` : "";
}

export function formatOrganizationMoney(amountCents: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountCents / 100);
}

export async function getOrganizationDashboard() {
  return apiRequest<OrganizationDashboard>("/organization/dashboard", {
    method: "GET",
  });
}

export async function listOrganizationShifts(params?: {
  status?: string;
  department?: string;
  role?: string;
  date?: string;
  from?: string;
  to?: string;
  search?: string;
}) {
  return apiRequest<OrganizationShiftList>(`/organization/shifts${buildQuery(params)}`, {
    method: "GET",
  });
}

export async function getOrganizationShiftOptions() {
  return apiRequest<OrganizationShiftOptions>("/organization/shift-options", {
    method: "GET",
  });
}

export async function createOrganizationShift(payload: {
  department?: string;
  role: string;
  facilityName?: string;
  address?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  placeId?: string;
  startsAt: string;
  endsAt: string;
  requiredSlots: number;
  payAmountCents: number;
  currency?: string;
  priority?: "normal" | "urgent";
  notes?: string;
}) {
  const detail = await apiRequest<OrganizationShiftDetail>("/organization/shifts", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return detail.shift;
}

export async function getOrganizationShift(shiftId: string) {
  return apiRequest<OrganizationShiftDetail>(`/organization/shifts/${encodeURIComponent(shiftId)}`, {
    method: "GET",
  });
}

export async function listOrganizationShiftMessages(
  shiftId: string,
  params?: { before?: string; limit?: number },
) {
  const query = buildQuery(params);
  return apiRequest<OrganizationShiftMessage[]>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/messages${query}`,
    {
      method: "GET",
    },
  );
}

export async function sendOrganizationShiftMessage(
  shiftId: string,
  payload: {
    body?: string;
    professionalUserId?: string;
    attachments?: OrganizationShiftMessage["attachments"];
  },
) {
  return apiRequest<OrganizationShiftMessage>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateOrganizationShiftMessage(
  shiftId: string,
  messageId: string,
  payload: {
    body?: string;
    attachments?: OrganizationShiftMessage["attachments"];
  },
) {
  return apiRequest<OrganizationShiftMessage>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteOrganizationShiftMessage(shiftId: string, messageId: string) {
  return apiRequest<OrganizationShiftMessage>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/messages/${encodeURIComponent(messageId)}`,
    { method: "DELETE" },
  );
}

export async function markOrganizationShiftMessagesRead(shiftId: string) {
  return apiRequest<{ updated: number }>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/messages/read`,
    { method: "POST" },
  );
}

export async function sendOrganizationShiftTyping(shiftId: string, typing: boolean) {
  return apiRequest<{ sent: number }>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/typing`,
    {
      method: "POST",
      body: JSON.stringify({ typing }),
    },
  );
}

export function getOrganizationLiveUrl() {
  return `${API_BASE_URL}/organization/live`;
}

export async function updateOrganizationShift(
  shiftId: string,
  payload: Partial<{
    department: string;
    role: string;
    startsAt: string;
    endsAt: string;
    facilityName: string;
    address: string;
    location: string;
    latitude: number;
    longitude: number;
    placeId: string;
    requiredSlots: number;
    payAmountCents: number;
    priority: "normal" | "urgent";
    notes: string;
  }>,
) {
  return apiRequest<OrganizationShift>(`/organization/shifts/${encodeURIComponent(shiftId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fundOrganizationShift(
  shiftId: string,
  payload: { paymentReference?: string },
) {
  return apiRequest<OrganizationShift>(`/organization/shifts/${encodeURIComponent(shiftId)}/fund`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function publishOrganizationShift(
  shiftId: string,
  payload?: { requireFunding?: boolean },
) {
  return apiRequest<OrganizationShift>(`/organization/shifts/${encodeURIComponent(shiftId)}/publish`, {
    method: "POST",
    body: payload ? JSON.stringify(payload) : undefined,
  });
}

export async function getOrganizationBillingCredit() {
  return apiRequest<OrganizationBillingCredit>("/organization/billing/credit", {
    method: "GET",
  });
}

/**
 * Starts a subscription with whichever provider bills the organisation's
 * country: Stripe for the UK, Paystack for Nigeria.
 */
export async function initializeOrganizationSubscription(
  plan: "starter" | "growth",
  country = "GB",
) {
  return apiRequest<{
    authorizationUrl: string;
    reference: string;
    plan: string;
    provider?: string;
  }>("/organization/billing/subscription/initialize", {
    method: "POST",
    body: JSON.stringify({ plan, country }),
  });
}

/** @deprecated Use initializeOrganizationSubscription, which routes by country. */
export const initializeOrganizationStripeSubscription = (
  plan: "starter" | "growth",
) => initializeOrganizationSubscription(plan, "GB");

export async function inviteProfessionalsToOrganizationShift(
  shiftId: string,
  professionalUserIds: string[],
) {
  return apiRequest<{ invited: number; professionals: Array<Record<string, unknown>> }>(
    `/organization/shifts/${encodeURIComponent(shiftId)}/invite-professionals`,
    {
      method: "POST",
      body: JSON.stringify({ professionalUserIds }),
    },
  );
}

export async function generateOrganizationWeeklyInvoice(payload?: {
  periodStart?: string;
  periodEnd?: string;
}) {
  return apiRequest<Record<string, unknown>>("/organization/billing/invoices/generate", {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export async function cancelOrganizationShift(shiftId: string, reason: string) {
  return apiRequest<OrganizationShift>(`/organization/shifts/${encodeURIComponent(shiftId)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function repostOrganizationShift(shiftId: string) {
  return apiRequest<OrganizationShift>(`/organization/shifts/${encodeURIComponent(shiftId)}/repost`, {
    method: "POST",
  });
}

export async function markOrganizationAttendance(
  assignmentId: string,
  status: "checked_in" | "started" | "completed" | "missed" | "cancelled",
  note?: string,
) {
  return apiRequest<OrganizationAssignment>(
    `/organization/assignments/${encodeURIComponent(assignmentId)}/attendance`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, note }),
    },
  );
}

export async function listOrganizationProfessionals(params?: {
  status?: string;
  department?: string;
}) {
  return apiRequest<OrganizationProfessional[]>(
    `/organization/professionals${buildQuery(params)}`,
    {
      method: "GET",
    },
  );
}

export async function listOrganizationTeamMembers() {
  return apiRequest<OrganizationTeamMember[]>("/organization/team-members", {
    method: "GET",
  });
}

export async function getOrganizationProfessional(professionalUserId: string) {
  return apiRequest<OrganizationProfessional>(
    `/organization/professionals/${encodeURIComponent(professionalUserId)}`,
    {
      method: "GET",
    },
  );
}

export async function getOrganizationReports(params?: {
  from?: string;
  to?: string;
  department?: string;
  role?: string;
}) {
  return apiRequest<OrganizationReports>(`/organization/reports${buildQuery(params)}`, {
    method: "GET",
  });
}

export async function listOrganizationAttendance(params?: {
  from?: string;
  to?: string;
  department?: string;
  role?: string;
}) {
  return apiRequest<OrganizationAttendanceRow[]>(
    `/organization/reports/attendance${buildQuery(params)}`,
    {
      method: "GET",
    },
  );
}

export async function exportOrganizationReports(payload: {
  format: "csv" | "pdf" | "xlsx";
  from?: string;
  to?: string;
  department?: string;
  role?: string;
}) {
  return apiRequest<{
    exportId: string;
    status: string;
    format: string;
    report: OrganizationReports;
    downloadUrl?: string;
    legacyDownloadUrl?: string;
  }>("/organization/reports/export", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getOrganizationReportDownloadUrl(exportId: string) {
  return `${API_BASE_URL}/organization/reports/exports/${encodeURIComponent(exportId)}/download`;
}

export async function getOrganizationSettings() {
  return apiRequest<OrganizationSettings>("/organization/settings", {
    method: "GET",
  });
}

export async function updateOrganizationPreferences(payload: Record<string, unknown>) {
  return apiRequest<OrganizationSettings>("/organization/settings/preferences", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateOrganizationOperatingPreference(payload: Record<string, unknown>) {
  return apiRequest<OrganizationSettings>("/organization/settings/operating-preference", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateOrganizationNotificationPreferences(payload: Record<string, unknown>) {
  return apiRequest<OrganizationSettings>("/organization/settings/notifications", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateOrganizationSecurityPreferences(payload: Record<string, unknown>) {
  return apiRequest<OrganizationSettings>("/organization/settings/security", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function changeOrganizationPassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiRequest<{ message: string }>("/organization/settings/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listOrganizationNotifications(params?: {
  unreadOnly?: boolean;
  limit?: number;
}) {
  return apiRequest<OrganizationNotification[]>(
    `/organization/notifications${buildQuery(params)}`,
    {
      method: "GET",
    },
  );
}

export async function markOrganizationNotificationRead(notificationId: string) {
  return apiRequest<OrganizationNotification>(
    `/organization/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
    },
  );
}

export async function getOrganizationReferrals() {
  return apiRequest<OrganizationReferrals>("/organization/referrals", {
    method: "GET",
  });
}

// ---------------------------------------------------------------------------
// Subscription and plan
//
// What the organisation pays Swift HELP for its plan, and the staffing
// commission that plan confers. Separate from the weekly staffing invoices.
// ---------------------------------------------------------------------------

export type OrganizationPlanOption = {
  id: string;
  planCode: string | null;
  name: string;
  description: string | null;
  currency: string;
  monthlyPrice: number;
  monthlyPriceMinor: number | null;
  staffingCommissionPercentage: number;
  features: string[];
  taxInclusive: boolean;
  isCurrent: boolean;
};

export type OrganizationSubscriptionOverview = {
  planCode: string | null;
  plan: "starter" | "growth";
  planName: string;
  status: string | null;
  staffingCommissionPercentage: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  renewsAt: string | null;
  cancelAtPeriodEnd: boolean;
  graceUntil: string | null;
  hasSubscription: boolean;
  plans: OrganizationPlanOption[];
};

export type OrganizationSubscriptionInvoice = {
  id: string | null;
  number: string | null;
  status: string | null;
  amountMinor: number;
  currency: string;
  createdAt: string | null;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
  /**
   * The tax split recorded when the charge was taken. Null for a charge
   * taken before it was recorded; `applied: false` where none was due.
   */
  tax?: {
    grossMinor: number;
    netMinor: number;
    taxMinor: number;
    ratePercentage: number;
    label: string;
    applied: boolean;
    country: string;
  } | null;
};

export function getOrganizationSubscription(country?: string) {
  const query = country ? `?country=${encodeURIComponent(country)}` : "";
  return apiRequest<OrganizationSubscriptionOverview>(
    `/organization/subscription${query}`,
    { method: "GET" },
  );
}

/** What a plan change would cost. Charges nothing. */
export function previewOrganizationPlanChange(plan: "starter" | "growth") {
  return apiRequest<{
    amountDueMinor: number | null;
    currency: string | null;
    nextPaymentAt: string | null;
    target: string;
  }>("/organization/subscription/preview", {
    method: "POST",
    body: JSON.stringify({ plan }),
  });
}

export function changeOrganizationPlan(plan: "starter" | "growth") {
  return apiRequest<{ planCode: string; status: string; changedAt: string }>(
    "/organization/subscription/change",
    { method: "POST", body: JSON.stringify({ plan }) },
  );
}

export function cancelOrganizationSubscription() {
  return apiRequest<{
    cancelAtPeriodEnd: boolean;
    effectiveAt: string | null;
    status: string | null;
  }>("/organization/subscription/cancel", { method: "POST" });
}

export function reactivateOrganizationSubscription() {
  return apiRequest<{
    cancelAtPeriodEnd: boolean;
    effectiveAt: string | null;
    status: string | null;
  }>("/organization/subscription/reactivate", { method: "POST" });
}

export function openOrganizationBillingPortal() {
  return apiRequest<{ url: string }>("/organization/subscription/portal", {
    method: "POST",
  });
}

export function getOrganizationSubscriptionInvoices() {
  return apiRequest<{
    invoices: OrganizationSubscriptionInvoice[];
    unavailable?: boolean;
  }>("/organization/subscription/invoices", { method: "GET" });
}

/**
 * Somebody the organisation has authorised to agree to consultation
 * extensions on its behalf.
 *
 * Deliberately not an organisation staff role. Being on this list lets a
 * person agree to more time on a consultation the organisation is paying
 * for, and nothing else.
 */
export type OrganizationExtensionApprover = {
  id: string;
  approverUserId: string;
  name: string | null;
  email: string | null;
  nominatedAt: string;
};

export function getOrganizationExtensionApprovers() {
  return apiRequest<OrganizationExtensionApprover[]>(
    "/organization/extension-approvers",
    { method: "GET" },
  );
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Takes whichever handle the organisation has to hand.
 *
 * An account id or a sign-in email both identify one person. Which was
 * typed is a question this can answer, so the screen does not have to ask.
 */
export function nominateOrganizationExtensionApprover(handle: string) {
  const value = handle.trim();
  return apiRequest<OrganizationExtensionApprover[]>(
    "/organization/extension-approvers",
    {
      method: "POST",
      body: JSON.stringify(
        UUID.test(value) ? { approverUserId: value } : { approverEmail: value },
      ),
    },
  );
}

/**
 * Takes the authority away.
 *
 * The record of who held it, and until when, is kept on the server: that is
 * exactly what an audit asks about afterwards.
 */
export function withdrawOrganizationExtensionApprover(approverId: string) {
  return apiRequest<OrganizationExtensionApprover[]>(
    `/organization/extension-approvers/${approverId}`,
    { method: "DELETE" },
  );
}
