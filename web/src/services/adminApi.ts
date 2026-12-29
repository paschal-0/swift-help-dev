"use client";

import { ApiRequestError, apiRequest } from "./authApi";
import type { MessageResponse } from "./authApi";

export type SuperAdminMetric = {
  label: string;
  value: number;
  format: "number" | "currency";
  changePercent: number;
  trend: "up" | "down";
  helper: string;
};

export type SuperAdminActivity = {
  type: string;
  text: string;
  occurredAt: string;
  countryCode?: string | null;
  countryName?: string | null;
  actor?: string | null;
  status?: string | null;
  reference?: string | null;
};

/** Activity and finance totals for one country. */
export type AdminCountryBreakdownRow = {
  countryCode: string | null;
  countryName: string;
  totalAccounts: number;
  patients: number;
  professionals: number;
  organizations: number;
  pendingApprovals: number;
  appointments: number;
  completedAppointments: number;
  openAppointments: number;
  cancelledAppointments: number;
  flaggedAppointments: number;
  aiTriageChecks: number;
  openShifts: number;
  transactions: number;
  revenue: Array<{ currency: string; amount: number }>;
  lastActivityAt: string | null;
};

export type SuperAdminHealthRow = {
  label: string;
  value: number;
  unit: string;
  status: "good" | "warning";
};

export type SuperAdminTrendPoint = {
  date: string;
  count: number;
};

export type SuperAdminDashboard = {
  generatedAt: string;
  admin: {
    platformName: string;
    roleLabel: string;
  };
  metrics: SuperAdminMetric[];
  liveActivity: SuperAdminActivity[];
  systemHealth: SuperAdminHealthRow[];
  charts: {
    patientTrend: SuperAdminTrendPoint[];
    consultationTrend: SuperAdminTrendPoint[];
    workforceUtilization: {
      utilizationRate: number;
      available: number;
      onShift: number;
      unavailable: number;
    };
  };
  upcomingShifts: Array<{
    id: string;
    code: string;
    organization: string;
    department: string;
    dateTime: string;
    required: number;
    filled: number;
    status: string;
  }>;
  recentTransactions: Array<{
    id: string;
    label: string;
    amount: number;
    currency: string;
    status: string;
  }>;
  topRegions: Array<{
    region: string;
    count: number;
  }>;
  countryBreakdown: AdminCountryBreakdownRow[];
};

export type AdminFraudFlagSeverity = "low" | "medium" | "high";
export type AdminFraudFlagStatus = "open" | "resolved" | "dismissed";
export type AdminFraudFlagTargetType =
  | "user"
  | "payment"
  | "booking"
  | "professional"
  | "referral"
  | "shift";

export type AdminFraudFlag = {
  id: string;
  ruleKey: string;
  targetType: AdminFraudFlagTargetType;
  targetId: string;
  userId: string | null;
  severity: AdminFraudFlagSeverity;
  status: AdminFraudFlagStatus;
  score: number;
  title: string;
  reason: string;
  evidence: Array<Record<string, unknown>>;
  metadata: Record<string, unknown> | null;
  source: "auto" | "manual";
  resolvedByUserId: string | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminFraudFlagsResponse = {
  summary: {
    open: number;
    high: number;
    medium: number;
    resolved: number;
    autoDetectionEnabled: boolean;
  };
  data: AdminFraudFlag[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminReportCard = {
  label: string;
  value: number;
  format: "number" | "currency" | "duration" | "rating";
  changePercent: number;
  trend: "up" | "down";
  helper: string;
};

export type AdminReportPoint = {
  date: string;
  count?: number;
  total?: number;
  subscriptions?: number;
  commissions?: number;
  shifts?: number;
  consultations?: number;
  completed?: number;
  cancelled?: number;
};

export type AdminReportsAnalytics = {
  generatedAt: string;
  currency: string;
  overview: {
    cards: AdminReportCard[];
    charts: {
      userGrowth: AdminReportPoint[];
      consultationType: { video: number; inPerson: number };
      revenueOverTime: AdminReportPoint[];
      shiftsVsConsultations: AdminReportPoint[];
    };
    topProfessionals: AdminProfessionalReportRow[];
  };
  financial: {
    cards: AdminReportCard[];
    charts: {
      monthlyRevenue: AdminReportPoint[];
      subscriptionPlanRevenue: Array<{ label: string; amount: number }>;
    };
    transactions: Array<{
      id: string;
      from: string;
      avatarUrl: string | null;
      type: string;
      amount: number;
      currency: string;
      date: string;
      method: string;
      status: string;
    }>;
  };
  operational: {
    cards: AdminReportCard[];
    charts: {
      bookingsVsCancellations: AdminReportPoint[];
      consultationType: { video: number; inPerson: number };
      organizationFillRates: Array<{ organization: string; fillRate: number }>;
      aiSymptomUsage: AdminReportPoint[];
    };
    appointments: Array<{
      id: string;
      patient: string;
      patientAvatarUrl: string | null;
      professional: string;
      professionalAvatarUrl: string | null;
      type: string;
      date: string;
      duration: string;
      status: string;
    }>;
  };
  professional: {
    cards: AdminReportCard[];
    charts: {
      specialtyConsultations: Array<{ label: string; count: number }>;
      ratingDistribution: Array<{ rating: number; count: number }>;
    };
    leaderboard: AdminProfessionalReportRow[];
  };
};

export type AdminProfessionalReportRow = {
  id: string;
  name: string;
  avatarUrl: string | null;
  specialty: string;
  consultations: number;
  shifts: number;
  averageRating: number;
  revenue: number;
  currency: string;
  status: string;
};

export type AdminNotification = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

export type AdminTeamRole = "admin" | "super_admin";
export type AdminTeamStatus = "active" | "suspended";

export type AdminTeamMember = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: AdminTeamRole;
  roleLabel: string;
  permission: string;
  status: AdminTeamStatus;
  isVerified: boolean;
  joinedAt: string;
  lastActiveAt: string;
  avatarUrl: string | null;
};

export type AdminTeamResponse = {
  summary: {
    totalAdmins: number;
    superAdmins: number;
    standardAdmins: number;
  };
  data: AdminTeamMember[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type InviteAdminTeamMemberPayload = {
  fullName: string;
  email: string;
  phoneNumber?: string;
  role?: AdminTeamRole;
};

export type AdminPatientListItem = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  status: "active" | "suspended";
  joinedAt: string;
  location: string;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
};

export type AdminPatientMedication = {
  name: string;
  dateIssued: string;
  duration: string;
};

export type AdminPatientDetail = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  status: "active" | "suspended";
  isVerified: boolean;
  joinedAt: string;
  avatarUrl: string | null;
  personalInformation: {
    gender: string | null;
    dateOfBirth: string | null;
    phoneNumber: string | null;
    email: string;
    address: string | null;
    location: string | null;
  };
  medicalInformation: {
    allergies: string[];
    medications: AdminPatientMedication[];
    supplements: AdminPatientMedication[];
    healthConditions: string[];
    bloodGroup: string | null;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  } | null;
  onboardingCompleted: boolean;
};

export type AdminPatientsResponse = {
  summary: {
    totalPatients: number;
    activePatients: number;
    inactivePatients: number;
    suspendedPatients: number;
  };
  data: AdminPatientListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminProfessionalListItem = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  status: "active" | "inactive" | "suspended";
  joinedAt: string;
  location: string;
  avatarUrl: string | null;
  specialization: string;
  rating: number;
  consultationType: string;
  subscriptionTier: "starter" | "pro";
  onboardingCompleted: boolean;
  verificationStatus: "pending" | "under_review" | "approved" | "rejected" | "suspended";
};

export type AdminProfessionalDocument = {
  id: string;
  fileId: string | null;
  name: string;
  sizeLabel: string;
  url: string | null;
  mimeType?: string | null;
  status: string;
};

export type AdminProfessionalDetail = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  status: "active" | "inactive" | "suspended";
  isVerified: boolean;
  joinedAt: string;
  avatarUrl: string | null;
  rating: number;
  personalInformation: {
    gender: string | null;
    dateOfBirth: string | null;
    phoneNumber: string | null;
    email: string;
    address: string | null;
    location: string | null;
  };
  professionalInformation: {
    licenseNumber: string | null;
    specialization: string | null;
    /** Provider role assigned by an admin; null means it is inferred. */
    providerRoleId: string | null;
    providerRoleName: string | null;
    providerCategoryId: string | null;
    providerCategoryName: string | null;
    countryCode: string | null;
    countryName: string | null;
    consultationType: string | null;
    subscriptionTier: "starter" | "pro";
    experienceYears: number | null;
    professionalBio: string | null;
    verificationStatus: "pending" | "under_review" | "approved" | "rejected" | "suspended";
  };
  pricing: {
    currencyCode: string;
    videoConsultationRateCents: number | null;
    inPersonVisitRateCents: number | null;
  };
  medicalLicense: AdminProfessionalDocument[];
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  } | null;
  onboardingCompleted: boolean;
};

export type AdminProfessionalsResponse = {
  summary: {
    totalProfessionals: number;
    activeProfessionals: number;
    inactiveProfessionals: number;
    suspendedProfessionals: number;
  };
  data: AdminProfessionalListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminOrganizationStatus = "active" | "inactive" | "pending" | "suspended";

export type AdminOrganizationListItem = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  plan: string;
  joinedAt: string;
  status: AdminOrganizationStatus;
  location: string;
  avatarUrl: string | null;
  organizationType: string;
  onboardingCompleted: boolean;
  verificationStatus: "pending" | "approved" | "rejected";
};

export type AdminOrganizationTeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  acceptedAt: string | null;
};

export type AdminOrganizationDetail = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  status: AdminOrganizationStatus;
  isVerified: boolean;
  joinedAt: string;
  avatarUrl: string | null;
  organizationInformation: {
    name: string;
    type: string;
    address: string | null;
    primaryEmail: string;
    primaryPhone: string | null;
    memberSince: string;
    totalStaff: number;
    numberOfLocations: number | null;
    facilityName: string | null;
    facilityAddress: string | null;
    timezone: string | null;
    currencyCode: string;
    verificationStatus: "pending" | "approved" | "rejected";
  };
  contactInformation: {
    displayName: string;
    email: string;
    phoneNumber: string | null;
    address: string | null;
    location: string | null;
  };
  teamMembers: AdminOrganizationTeamMember[];
  departments: string[];
  onboardingCompleted: boolean;
};

export type AdminOrganizationsResponse = {
  summary: {
    totalOrganizations: number;
    activeOrganizations: number;
    pendingOrganizations: number;
    suspendedOrganizations: number;
  };
  data: AdminOrganizationListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminBookingStatus =
  | "upcoming"
  | "ongoing"
  | "completed"
  | "missed"
  | "cancelled";

export type AdminBookingParty = {
  id: string | null;
  name: string;
  email: string | null;
  avatarUrl: string | null;
};

/** Admin flag on a consultation, for conduct or clinical concerns. */
export type AdminBookingFlag = {
  status: "open" | "resolved" | "dismissed" | null;
  reason: string | null;
  flaggedAt: string | null;
  flaggedByUserId: string | null;
  resolvedAt: string | null;
  resolvedByUserId: string | null;
  resolutionNote: string | null;
};

export type AdminBookingListItem = {
  id: string;
  code: string;
  patient: AdminBookingParty;
  professional: AdminBookingParty;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  dateTime: string;
  type: string;
  mode: string;
  status: AdminBookingStatus;
  reason: string | null;
  flag: AdminBookingFlag;
  createdAt: string;
  updatedAt: string;
};

export type AdminBookingDetail = AdminBookingListItem & {
  durationMinutes: number | null;
  reminders: {
    email: boolean;
    sms: boolean;
    reminderSentAt: string | null;
  };
  shareSummaryWithProvider: boolean;
  meetingUrl: string | null;
};

export type AdminBookingsResponse = {
  summary: {
    totalBookings: number;
    upcomingBookings: number;
    completedBookings: number;
    liveBookings: number;
    cancelledBookings: number;
    flaggedBookings: number;
  };
  data: AdminBookingListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminReviewSentiment = "positive" | "neutral" | "critical";

export type AdminReviewParty = {
  id: string | null;
  name: string;
  email: string | null;
  avatarUrl: string | null;
};

export type AdminReviewProfessional = AdminReviewParty & {
  specialization: string;
};

export type AdminReviewListItem = {
  id: string;
  professional: AdminReviewProfessional;
  patient: AdminReviewParty;
  consultationId: string | null;
  rating: number;
  sentiment: AdminReviewSentiment;
  comment: string | null;
  date: string;
  createdAt: string;
};

export type AdminReviewDetail = AdminReviewListItem & {
  professionalProfile: {
    verificationStatus: "pending" | "approved" | "rejected";
    consultationType: string;
    primaryPracticeLocation: string | null;
    licenseNumber: string | null;
  };
  professionalReviews: {
    summary: {
      totalReviews: number;
      averageRating: number;
      criticalReviews: number;
      positiveReviews: number;
      negativeReviews: number;
      fiveStarReviews: number;
      uniqueProfessionals: number;
    };
    distribution: Array<{
      rating: number;
      count: number;
      percentage: number;
    }>;
    data: AdminReviewListItem[];
  };
};

export type AdminReviewsResponse = {
  summary: {
    totalReviews: number;
    averageRating: number;
    criticalReviews: number;
    positiveReviews: number;
    negativeReviews: number;
    fiveStarReviews: number;
    uniqueProfessionals: number;
  };
  charts: {
    ratingDistribution: Array<{
      rating: number;
      count: number;
      percentage: number;
    }>;
    topProfessionals: Array<{
      id: string;
      name: string;
      avatarUrl: string | null;
      specialization: string;
      reviewCount: number;
      averageRating: number;
    }>;
  };
  data: AdminReviewListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminShiftStatus =
  | "draft"
  | "awaiting_funding"
  | "open"
  | "partially_filled"
  | "filled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired";

export type AdminShiftListItem = {
  id: string;
  code: string;
  organization: string;
  organizationUserId: string | null;
  department: string;
  role: string;
  facilityName: string;
  location: string;
  startsAt: string | null;
  endsAt: string | null;
  dateTime: string;
  requiredSlots: number;
  acceptedSlots: number;
  completedSlots: number;
  missedSlots: number;
  status: AdminShiftStatus;
  priority: "normal" | "urgent" | string;
  paymentStatus: string;
  payAmount: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminShiftDetail = AdminShiftListItem & {
  address: string;
  notes: string | null;
  publishedAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  cancellationReason: string | null;
  fundedAmount: string;
  releasedAmount: string;
  remainingAmount: string;
  assignments: Array<{
    id: string;
    professionalUserId: string;
    status: string;
    checkedInAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    missedAt: string | null;
    cancelledAt: string | null;
  }>;
};

export type AdminShiftsResponse = {
  summary: {
    totalShifts: number;
    upcomingShifts: number;
    completedShifts: number;
    ongoingShifts: number;
    cancelledShifts: number;
  };
  data: AdminShiftListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminAiRiskLevel = "low" | "medium" | "high";

export type AdminAiSymptomUser = {
  id: string | null;
  name: string;
  email: string | null;
  avatarUrl: string | null;
};

export type AdminAiSymptomCheckListItem = {
  id: string;
  code: string;
  user: AdminAiSymptomUser;
  title: string;
  primarySymptom: string;
  associatedSymptoms: string;
  duration: string;
  severity: string;
  recommendedCareType: string;
  urgencyLevel: string;
  riskLevel: AdminAiRiskLevel;
  status: string;
  date: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminAiSymptomCheckDetail = AdminAiSymptomCheckListItem & {
  followUpWindow: string;
  recommendationTitle: string;
  recommendationDescription: string;
  redFlags: string[];
  nextSteps: string[];
  symptoms: Record<string, unknown>;
  answers: Record<string, unknown>;
};

export type AdminAiSymptomChecksResponse = {
  summary: {
    totalSymptomChecks: number;
    uniqueUsers: number;
    highRiskResults: number;
    completionRate: number;
  };
  charts: {
    trend: {
      labels: string[];
      totalChecks: number[];
      uniqueUsers: number[];
    };
    riskDistribution: {
      low: number;
      medium: number;
      high: number;
      total: number;
    };
    topSymptoms: Array<{
      symptom: string;
      count: number;
      percentage: number;
    }>;
  };
  data: AdminAiSymptomCheckListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminAuditLogCategory =
  | "all"
  | "users"
  | "verification"
  | "payment"
  | "system";

export type AdminAuditLog = {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  actionLabel: string;
  category: string;
  details: Record<string, unknown> | null;
  targetUserId: string | null;
  targetUserType: string | null;
  targetDetail: string;
  ipAddress: string;
  userAgent: string | null;
  createdAt: string;
};

export type AdminAuditLogsResponse = {
  summary: {
    totalLogEntries: number;
    criticalActionsToday: number;
    verificationsToday: number;
  };
  data: AdminAuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type AdminSystemConfig = {
  id: string;
  key: string;
  value: string;
  description: string;
  category?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProviderCategoryConfig = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
};

export type ProviderRoleConfig = {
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

export type ProviderRolesConfig = {
  categories: ProviderCategoryConfig[];
  roles: ProviderRoleConfig[];
  deletedRoleIds?: string[];
};

export type AdminReferralRate = {
  level: number;
  title: string;
  regionCode: string;
  currency: string;
  patientSignup: number;
  professionalSignup: number;
  organizationOnboarded: number;
  unlockMinReferrals: number;
  unlockMinProfessionals: number;
  unlockMinOrganizations: number;
};

export type AdminReferralTier = {
  level: number;
  badge: string;
  title: string;
  description: string;
  activeCount: number;
  totalPaidCents: number;
  currency: string;
  metrics: Array<{
    label: string;
    value: string;
  }>;
  thresholds: {
    referrals: number;
    professionals: number;
    organizations: number;
  };
};

export type AdminReferrerListItem = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  userType: string;
  level: string;
  referralCount: number;
  earnedCents: number;
  pendingCents: number;
  currency: string;
  status: string;
  joinedAt: string;
};

export type AdminReferralPayout = {
  id: string;
  referrerId: string;
  referrerName: string;
  referrerAvatarUrl: string | null;
  referredUserName: string;
  referredUserType: string;
  level: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
};

export type AdminReferralsResponse = {
  summary: {
    totalReferrals: number;
    totalPaidOutCents: number;
    pendingPaidOutCents: number;
    level3Ambassadors: number;
    currency: string;
  };
  tiers: AdminReferralTier[];
  referrers: {
    data: AdminReferrerListItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  payouts: {
    data: AdminReferralPayout[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  rates: AdminReferralRate[];
};

export type AdminPaymentStatus =
  | "pending"
  | "completed"
  | "failed"
  | "refunded"
  | "partially_refunded"
  | "cancelled";

export type AdminPaymentType =
  | "subscription"
  | "consultation"
  | "shift_booking"
  | "commission"
  | "refund"
  | "withdrawal";

export type AdminPaymentUser = {
  id: string;
  name: string;
  email: string | null;
  role: string;
  avatarUrl: string | null;
};

export type AdminPaymentTransaction = {
  id: string;
  user: AdminPaymentUser;
  userType: string;
  type: AdminPaymentType | string;
  status: AdminPaymentStatus | string;
  amount: number;
  platformFee: number;
  professionalFee: number;
  currency: string;
  paymentMethod: string;
  externalTransactionId: string;
  metadata: Record<string, unknown>;
  refundedAt: string | null;
  refundAmount: number | null;
  refundReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPaymentSubscriptionRow = {
  id: string;
  transactionId: string;
  user: AdminPaymentUser;
  userType: string;
  plan: string;
  startedAt: string;
  nextBillingAt: string;
  amount: number;
  currency: string;
  status: string;
};

export type AdminPaymentReferralPayoutRow = {
  id: string;
  referrer: AdminPaymentUser;
  level: string;
  trigger: string;
  amount: number;
  currency: string;
  bankWallet: string;
  status: string;
  createdAt: string;
};

export type AdminConsultationEscrowRow = {
  id: string;
  consultationId: string;
  appointmentId: string | null;
  payer: AdminPaymentUser & { id: string | null };
  professional: AdminPaymentUser;
  consultationLabel: string;
  consultationStatus: string | null;
  completionConfirmationStatus: string | null;
  paymentStatus: string | null;
  escrowStatus: string;
  /**
   * Set only where somebody has established that this payment was never
   * real money - the processor has no transaction for it. Null otherwise.
   */
  classifiedAs: "test" | null;
  amount: number;
  platformFee: number;
  professionalAmount: number;
  patientRefund?: number;
  paidDurationMinutes?: number | null;
  billableDurationMinutes?: number | null;
  billableGross?: number | null;
  minimumBillableMinutes?: number | null;
  currency: string;
  disputedAt: string | null;
  reviewStartedAt: string | null;
  releasedAt: string | null;
  refundedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPaymentSettlementPolicy = {
  feeType: "none" | "percentage" | "fixed" | "percentage_plus_fixed";
  feePercentage: number;
  starterFeePercentage: number;
  proFeePercentage: number;
  fixedFeeCents: number;
  applyFeeTo: "billable_amount" | "full_payment";
  minimumBillableMinutes: number;
  unusedTimeRefundEnabled: boolean;
  disputeWindowHours: number;
  autoSettlementDelayHours: number;
  /** How long a patient has to confirm a consultation before the deadline. */
  confirmationWindowHours: number;
  /** What happens once that deadline passes. */
  confirmationTimeoutPolicy: "escalate" | "auto_release";
};

export type AdminPaymentPlanRow = {
  id: string;
  name: string;
  tier: string;
  targetUserType: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  isActive: boolean;
  isPopular: boolean;
};

export type AdminPaymentGatewayRow = {
  id: string;
  name: string;
  status: "connected" | "setup_needed" | string;
  actionLabel: string;
  updatedAt: string | null;
  fields: Array<{
    key: string;
    label: string;
    secret: boolean;
    placeholder: string;
    required?: boolean;
    helperText?: string | null;
    configured: boolean;
    maskedValue: string | null;
  }>;
};

export type AdminPaymentRoutingPolicy = {
  paystackCountries: string[];
  paystackCurrencies: string[];
  internationalProvider: "paystack" | "stripe";
};

export type AdminPaymentsOverview = {
  summary: {
    revenueThisMonth: number;
    revenueCurrency: string;
    revenueChangePercent: number;
    activeSubscriptions: number;
    pendingPayouts: number;
    pendingPayoutCurrency: string;
    failedPayments: number;
    escrowReviewCount?: number;
  };
  transactions: {
    data: AdminPaymentTransaction[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  subscriptions: {
    data: AdminPaymentSubscriptionRow[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  referralPayouts: {
    data: AdminPaymentReferralPayoutRow[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  escrows?: {
    data: AdminConsultationEscrowRow[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  configuration: {
    plans: AdminPaymentPlanRow[];
    gateways: AdminPaymentGatewayRow[];
    settlementPolicy: AdminPaymentSettlementPolicy;
    routingPolicy: AdminPaymentRoutingPolicy;
  };
};

export type AdminStripeWebhookEvent = {
  id: string;
  type: string;
  source: "platform" | "connect" | string;
  stripeAccountId: string | null;
  livemode: boolean;
  status: "processing" | "processed" | "failed" | string;
  attempts: number;
  error: string | null;
  processingStartedAt: string;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminStripeTransfer = {
  id: string;
  stripeTransferId: string;
  stripeAccountId: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "reversed" | string;
  destinationPaymentId: string | null;
  failureMessage: string | null;
  lastEventId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminStripePayout = {
  id: string;
  stripePayoutId: string;
  stripeAccountId: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "canceled" | string;
  arrivalDate: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  lastEventId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminStripeOperations = {
  events: AdminStripeWebhookEvent[];
  disputes: AdminStripeWebhookEvent[];
  transfers: AdminStripeTransfer[];
  payouts: AdminStripePayout[];
  meta: { limit: number };
};

export type UpdateAdminPatientPayload = {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
  location?: string;
  bloodGroup?: string;
  allergies?: string[];
  healthConditions?: string[];
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  } | null;
};

export type UpdateAdminProfessionalPayload = {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
  location?: string;
  professionalBio?: string;
  licenseNumber?: string;
  specialization?: string;
  /** Role id from the provider roles config; "" unassigns. */
  providerRoleId?: string;
  experienceYears?: number;
  consultationType?: string;
  subscriptionTier?: "starter" | "pro";
  currencyCode?: string;
  videoConsultationRateCents?: number;
  inPersonVisitRateCents?: number;
  uploadedDocuments?: Array<{
    name: string;
    sizeLabel: string;
    url?: string;
  }>;
};

export type UpdateAdminOrganizationPayload = {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  organisationName?: string;
  organisationType?: string;
  address?: string;
  companyEmail?: string;
  phone?: string;
  numberOfLocations?: number;
  facilityName?: string;
  facilityAddress?: string;
  currencyCode?: string;
};

type LegacyAdminDashboardStats = {
  users: {
    total: number;
    patients: number;
    professionals: number;
    organizations: number;
    newThisPeriod: number;
  };
  revenue: {
    total: number;
    currency: string;
  };
  activity: {
    totalConsultations: number;
    totalShifts: number;
  };
  pendingVerifications: number;
  period: {
    startDate: string;
    endDate: string;
  };
};

function emptyTrend(startDate: string) {
  const start = new Date(startDate);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date: date.toISOString().slice(0, 10),
      count: 0,
    };
  });
}

function mapLegacyStatsToDashboard(stats: LegacyAdminDashboardStats): SuperAdminDashboard {
  const trend = emptyTrend(stats.period.startDate);

  return {
    generatedAt: new Date().toISOString(),
    admin: {
      platformName: "SwiftHelp",
      roleLabel: "Super Admin",
    },
    metrics: [
      {
        label: "Active Patients",
        value: stats.users.patients,
        format: "number",
        changePercent: 0,
        trend: "up",
        helper: `${stats.users.newThisPeriod} new this period`,
      },
      {
        label: "Live Consultations",
        value: stats.activity.totalConsultations,
        format: "number",
        changePercent: 0,
        trend: "up",
        helper: "consultations this period",
      },
      {
        label: "Active professionals",
        value: stats.users.professionals,
        format: "number",
        changePercent: 0,
        trend: "up",
        helper: "verified platform users",
      },
      {
        label: "Open Shifts",
        value: stats.activity.totalShifts,
        format: "number",
        changePercent: 0,
        trend: "up",
        helper: "shifts this period",
      },
      {
        label: "AI triage request",
        value: stats.pendingVerifications,
        format: "number",
        changePercent: 0,
        trend: "down",
        helper: "pending verifications",
      },
      {
        label: "Revenue",
        value: stats.revenue.total,
        format: "currency",
        changePercent: 0,
        trend: "up",
        helper: `reported in ${stats.revenue.currency}`,
      },
    ],
    liveActivity: [],
    systemHealth: [
      { label: "User accounts", value: stats.users.total, unit: "users", status: "good" },
      { label: "Patients", value: stats.users.patients, unit: "accounts", status: "good" },
      { label: "Professionals", value: stats.users.professionals, unit: "accounts", status: "good" },
      { label: "Organizations", value: stats.users.organizations, unit: "accounts", status: "good" },
      { label: "Pending verifications", value: stats.pendingVerifications, unit: "items", status: stats.pendingVerifications ? "warning" : "good" },
      { label: "Admin API fallback", value: 1, unit: "active", status: "warning" },
    ],
    charts: {
      patientTrend: trend,
      consultationTrend: trend.map((point, index) => ({
        ...point,
        count: index === trend.length - 1 ? stats.activity.totalConsultations : 0,
      })),
      workforceUtilization: {
        utilizationRate: stats.users.professionals
          ? Math.min(100, Math.round((stats.activity.totalShifts / stats.users.professionals) * 100))
          : 0,
        available: stats.users.professionals,
        onShift: stats.activity.totalShifts,
        unavailable: 0,
      },
    },
    upcomingShifts: [],
    recentTransactions: [],
    topRegions: [],
    countryBreakdown: [],
  };
}

export async function getSuperAdminDashboard() {
  try {
    return await apiRequest<SuperAdminDashboard>("/admin/dashboard/platform", {
      method: "GET",
    });
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 404) {
      throw error;
    }

    const stats = await apiRequest<LegacyAdminDashboardStats>("/admin/dashboard/stats", {
      method: "GET",
    });

    return mapLegacyStatsToDashboard(stats);
  }
}

export async function getAdminReportsAnalytics() {
  return apiRequest<AdminReportsAnalytics>("/admin/reports/analytics", {
    method: "GET",
  });
}

export async function listAdminNotifications(params: { limit?: number } = {}) {
  const query = new URLSearchParams();

  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminNotification[]>(`/admin/notifications${suffix}`, {
    method: "GET",
  });
}

export async function markAdminNotificationRead(notificationId: string) {
  return apiRequest<AdminNotification>(`/admin/notifications/${notificationId}/read`, {
    method: "PUT",
  });
}

export async function listAdminPatients(params: {
  search?: string;
  isVerified?: boolean;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.isVerified !== undefined) {
    query.set("isVerified", String(params.isVerified));
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminPatientsResponse>(`/admin/patients${suffix}`, {
    method: "GET",
  });
}

export async function listAdminProfessionals(params: {
  search?: string;
  isVerified?: boolean;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.isVerified !== undefined) {
    query.set("isVerified", String(params.isVerified));
  }
  if (params.status) query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminProfessionalsResponse>(`/admin/professionals${suffix}`, {
    method: "GET",
  });
}

export async function listAdminOrganizations(params: {
  search?: string;
  isVerified?: boolean;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.isVerified !== undefined) {
    query.set("isVerified", String(params.isVerified));
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminOrganizationsResponse>(`/admin/organizations${suffix}`, {
    method: "GET",
  });
}

export async function listAdminBookings(params: {
  search?: string;
  status?: string;
  /** "open" | "resolved" | "dismissed" | "any" - filters by admin flag. */
  flagged?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.flagged && params.flagged !== "all") {
    query.set("flagged", params.flagged);
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminBookingsResponse>(`/admin/bookings${suffix}`, {
    method: "GET",
  });
}

export async function getAdminPatient(patientId: string) {
  return apiRequest<AdminPatientDetail>(`/admin/patients/${patientId}`, {
    method: "GET",
  });
}

export async function updateAdminPatient(
  patientId: string,
  payload: UpdateAdminPatientPayload,
) {
  return apiRequest<AdminPatientDetail>(`/admin/patients/${patientId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getAdminProfessional(professionalId: string) {
  return apiRequest<AdminProfessionalDetail>(`/admin/professionals/${professionalId}`, {
    method: "GET",
  });
}

export async function updateAdminProfessional(
  professionalId: string,
  payload: UpdateAdminProfessionalPayload,
) {
  return apiRequest<AdminProfessionalDetail>(`/admin/professionals/${professionalId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getAdminOrganization(organizationId: string) {
  return apiRequest<AdminOrganizationDetail>(`/admin/organizations/${organizationId}`, {
    method: "GET",
  });
}

export async function updateAdminOrganization(
  organizationId: string,
  payload: UpdateAdminOrganizationPayload,
) {
  return apiRequest<AdminOrganizationDetail>(`/admin/organizations/${organizationId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getAdminBooking(bookingId: string) {
  return apiRequest<AdminBookingDetail>(`/admin/bookings/${bookingId}`, {
    method: "GET",
  });
}

export async function listAdminReviews(params: {
  search?: string;
  rating?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.rating && params.rating !== "all") query.set("rating", params.rating);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminReviewsResponse>(`/admin/reviews${suffix}`, {
    method: "GET",
  });
}

export async function getAdminReview(reviewId: string) {
  return apiRequest<AdminReviewDetail>(`/admin/reviews/${reviewId}`, {
    method: "GET",
  });
}

export async function listAdminShifts(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminShiftsResponse>(`/admin/shifts${suffix}`, {
    method: "GET",
  });
}

export async function getAdminShift(shiftId: string) {
  return apiRequest<AdminShiftDetail>(`/admin/shifts/${shiftId}`, {
    method: "GET",
  });
}

export async function updateAdminShiftStatus(
  shiftId: string,
  payload: { status: AdminShiftStatus; reason?: string },
) {
  return apiRequest<AdminShiftDetail>(`/admin/shifts/${shiftId}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function flagAdminShift(
  shiftId: string,
  payload: { reason?: string } = {},
) {
  return apiRequest<MessageResponse>(`/admin/shifts/${shiftId}/flag`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function removeAdminShift(shiftId: string) {
  return apiRequest<MessageResponse>(`/admin/shifts/${shiftId}`, {
    method: "DELETE",
  });
}

export async function listAdminAiSymptomChecks(params: {
  search?: string;
  risk?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.risk && params.risk !== "all") query.set("risk", params.risk);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminAiSymptomChecksResponse>(`/admin/ai-symptom-checks${suffix}`, {
    method: "GET",
  });
}

export async function getAdminAiSymptomCheck(checkId: string) {
  return apiRequest<AdminAiSymptomCheckDetail>(`/admin/ai-symptom-checks/${checkId}`, {
    method: "GET",
  });
}

export async function updateAdminAiSymptomCheckStatus(
  checkId: string,
  payload: { status: string; reason?: string },
) {
  return apiRequest<AdminAiSymptomCheckDetail>(`/admin/ai-symptom-checks/${checkId}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function flagAdminAiSymptomCheck(
  checkId: string,
  payload: { reason?: string } = {},
) {
  return apiRequest<MessageResponse>(`/admin/ai-symptom-checks/${checkId}/flag`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function removeAdminAiSymptomCheck(checkId: string) {
  return apiRequest<MessageResponse>(`/admin/ai-symptom-checks/${checkId}`, {
    method: "DELETE",
  });
}

export async function listAdminAuditLogs(params: {
  search?: string;
  category?: AdminAuditLogCategory;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminAuditLogsResponse>(`/admin/logs${suffix}`, {
    method: "GET",
  });
}

export async function listAdminReferrals(params: {
  search?: string;
  level?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.level && params.level !== "all") query.set("level", params.level);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminReferralsResponse>(`/admin/referrals${suffix}`, {
    method: "GET",
  });
}

export async function updateAdminReferralLevel(
  level: number,
  payload: Partial<AdminReferralRate>,
) {
  return apiRequest<AdminReferralRate>(`/admin/referrals/levels/${level}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getAdminPaymentsOverview(params: {
  search?: string;
  status?: string;
  type?: string;
  country?: string;
  page?: number;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.type && params.type !== "all") query.set("type", params.type);
  if (params.country && params.country !== "all") {
    query.set("country", params.country);
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminPaymentsOverview>(`/admin/payments/overview${suffix}`, {
    method: "GET",
  });
}

export async function getAdminStripeOperations(limit = 50) {
  return apiRequest<AdminStripeOperations>(
    `/admin/payments/stripe-operations?limit=${encodeURIComponent(String(limit))}`,
    { method: "GET" },
  );
}

/** Countries that currently have accounts, for filter menus. */
export async function getAdminCountries() {
  return apiRequest<Array<{ countryCode: string; countryName: string }>>(
    "/admin/countries",
    { method: "GET" },
  );
}

export async function listAdminSystemConfigs(params: { category?: string } = {}) {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminSystemConfig[]>(`/admin/system-configs${suffix}`, {
    method: "GET",
  });
}

/** An account waiting for an admin to approve it. */
export type AdminVerificationAccount = {
  /** Profile id, which is what the review endpoints expect. */
  id: string;
  userId: string;
  verificationStatus: AdminVerificationStatus;
  verificationNotes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber?: string | null;
    createdAt?: string;
  } | null;
  // Professional fields
  professionalName?: string | null;
  specialization?: string | null;
  licenseNumber?: string | null;
  primaryPracticeLocation?: string | null;
  uploadedDocuments?: Array<{
    fileId?: string;
    name?: string;
    sizeLabel?: string;
    url?: string | null;
    mimeType?: string | null;
  }> | null;
  // Organisation fields
  organisationName?: string | null;
  organisationType?: string | null;
  companyEmail?: string | null;
  facilityAddress?: string | null;
  address?: string | null;
};

export type AdminPendingVerifications = {
  professionals: AdminVerificationAccount[];
  organizations: AdminVerificationAccount[];
  total: number;
};

export type AdminVerificationStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended";

export async function listAdminPendingVerifications(
  status?: AdminVerificationStatus,
) {
  return apiRequest<AdminPendingVerifications>(
    `/admin/verifications/pending${status ? `?status=${encodeURIComponent(status)}` : ""}`,
    { method: "GET" },
  );
}

export async function reviewAdminProfessionalVerification(
  professionalProfileId: string,
  payload: {
    status: AdminVerificationStatus;
    notes?: string;
    rejectionReason?: string;
  },
) {
  return apiRequest<AdminVerificationAccount>(
    `/admin/verifications/professionals/${encodeURIComponent(professionalProfileId)}`,
    { method: "PUT", body: JSON.stringify(payload) },
  );
}

export async function reviewAdminOrganizationVerification(
  organizationProfileId: string,
  payload: {
    status: AdminVerificationStatus;
    notes?: string;
    rejectionReason?: string;
  },
) {
  return apiRequest<AdminVerificationAccount>(
    `/admin/verifications/organizations/${encodeURIComponent(organizationProfileId)}`,
    { method: "PUT", body: JSON.stringify(payload) },
  );
}

export async function getAdminProviderRoles() {
  return apiRequest<ProviderRolesConfig>("/admin/provider-roles", {
    method: "GET",
  });
}

export async function updateAdminProviderRoles(payload: ProviderRolesConfig) {
  return apiRequest<ProviderRolesConfig>("/admin/provider-roles", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/**
 * The Legal Centre.
 *
 * Versions are rows, never edits. A published version is read-only: changing
 * what people agreed to after they agreed to it would destroy the only record
 * of what that was. Publishing is a separate action from saving.
 */
export type LegalDocumentStatus = "draft" | "published" | "archived";

export type LegalDocumentVersion = {
  id: string;
  version: string;
  countryCode: string | null;
  title: string;
  status: LegalDocumentStatus;
  effectiveAt: string;
  publishedAt: string | null;
  changeSummary: string | null;
  bodyLength: number;
};

export type LegalDocumentGroup = {
  slug: string;
  title: string;
  purpose: string;
  audience: "everyone" | "professionals" | "organisations";
  countrySpecific: boolean;
  acceptanceRequiredFrom: string[];
  versions: LegalDocumentVersion[];
};

export type LegalDocumentDetail = LegalDocumentVersion & {
  slug: string;
  body: string;
};

export async function listAdminLegalDocuments() {
  return apiRequest<LegalDocumentGroup[]>("/admin/legal/documents", {
    method: "GET",
  });
}

export async function getAdminLegalDocument(id: string) {
  return apiRequest<LegalDocumentDetail>(`/admin/legal/documents/${id}`, {
    method: "GET",
  });
}

export async function createAdminLegalDocument(payload: {
  slug: string;
  countryCode?: string | null;
  version: string;
  title?: string;
  body: string;
  changeSummary?: string | null;
  effectiveAt: string;
}) {
  return apiRequest<LegalDocumentDetail>("/admin/legal/documents", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminLegalDocument(
  id: string,
  payload: {
    title?: string;
    body?: string;
    changeSummary?: string | null;
    version?: string;
    effectiveAt?: string;
    countryCode?: string | null;
  },
) {
  return apiRequest<LegalDocumentDetail>(`/admin/legal/documents/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function publishAdminLegalDocument(id: string) {
  return apiRequest<LegalDocumentDetail>(
    `/admin/legal/documents/${id}/publish`,
    { method: "POST" },
  );
}

export async function deleteAdminLegalDocument(id: string) {
  return apiRequest<{ deleted: boolean }>(`/admin/legal/documents/${id}`, {
    method: "DELETE",
  });
}

export async function getAdminLegalAcceptances(slug: string) {
  return apiRequest<{
    slug: string;
    title: string;
    total: number;
    byVersion: Array<{ version: string; count: number }>;
  }>(`/admin/legal/acceptances/${slug}`, { method: "GET" });
}

/**
 * The social media addresses the public footer links to.
 *
 * A platform left out of the payload keeps whatever is stored, so saving one
 * account cannot clear the others. An empty string clears that one.
 */
export type AdminSocialLinks = {
  linkedin: string | null;
  facebook: string | null;
  instagram: string | null;
  x: string | null;
};

export async function getAdminSocialLinks() {
  return apiRequest<AdminSocialLinks>("/admin/social-links", {
    method: "GET",
  });
}

export async function updateAdminSocialLinks(
  payload: Partial<Record<keyof AdminSocialLinks, string>>,
) {
  return apiRequest<AdminSocialLinks>("/admin/social-links", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function createAdminSystemConfig(payload: {
  key: string;
  value: string;
  description: string;
  category?: string;
  isActive?: boolean;
}) {
  return apiRequest<AdminSystemConfig>("/admin/system-configs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminSystemConfig(
  configId: string,
  payload: Partial<Pick<AdminSystemConfig, "value" | "description" | "category" | "isActive">>,
) {
  return apiRequest<AdminSystemConfig>(`/admin/system-configs/${configId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiRequest<MessageResponse>("/admin/settings/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function configureAdminPaymentGateway(
  gatewayId: string,
  payload: { fields: Record<string, string> },
) {
  return apiRequest<AdminPaymentGatewayRow>(
    `/admin/payments/gateways/${encodeURIComponent(gatewayId)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateAdminPaymentSettlementPolicy(
  payload: Partial<AdminPaymentSettlementPolicy>,
) {
  return apiRequest<AdminPaymentSettlementPolicy>("/admin/payments/settlement-policy", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPaymentRoutingPolicy(
  payload: Partial<AdminPaymentRoutingPolicy>,
) {
  return apiRequest<AdminPaymentRoutingPolicy>("/admin/payments/routing-policy", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function testAdminPaymentGateway(gatewayId: string) {
  return apiRequest<{ message: string; gateway: AdminPaymentGatewayRow }>(
    `/admin/payments/gateways/${encodeURIComponent(gatewayId)}/test`,
    { method: "POST" },
  );
}

export async function disconnectAdminPaymentGateway(gatewayId: string) {
  return apiRequest<MessageResponse>(
    `/admin/payments/gateways/${encodeURIComponent(gatewayId)}`,
    { method: "DELETE" },
  );
}

export async function getAdminPaymentTransaction(transactionId: string) {
  return apiRequest<AdminPaymentTransaction>(`/admin/payments/transactions/${transactionId}`, {
    method: "GET",
  });
}

export async function flagAdminPaymentTransaction(
  transactionId: string,
  payload: { reason?: string } = {},
) {
  return apiRequest<MessageResponse>(`/admin/payments/transactions/${transactionId}/flag`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function removeAdminPaymentTransaction(transactionId: string) {
  return apiRequest<MessageResponse>(`/admin/payments/transactions/${transactionId}`, {
    method: "DELETE",
  });
}

export async function listAdminFraudFlags(params: {
  status?: AdminFraudFlagStatus | "all";
  severity?: AdminFraudFlagSeverity | "all";
  targetType?: AdminFraudFlagTargetType | "all";
  search?: string;
  page?: number;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.severity && params.severity !== "all") query.set("severity", params.severity);
  if (params.targetType && params.targetType !== "all") query.set("targetType", params.targetType);
  if (params.search) query.set("search", params.search);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminFraudFlagsResponse>(`/admin/fraud-flags${suffix}`, {
    method: "GET",
  });
}

export async function runAdminFraudScan() {
  return apiRequest<{
    enabled: boolean;
    created: number;
    open: number;
    flags: AdminFraudFlag[];
  }>("/admin/fraud-flags/scan", { method: "POST" });
}

export async function resolveAdminFraudFlag(
  flagId: string,
  payload: { action: "resolved" | "dismissed"; note?: string },
) {
  return apiRequest<MessageResponse & { flag: AdminFraudFlag }>(
    `/admin/fraud-flags/${encodeURIComponent(flagId)}/resolve`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export type PlatformMarginLine = {
  currency: string;
  payments: number;
  grossMinor: number;
  commissionMinor: number;
  processorCostMinor: number;
  netMinor: number;
  paymentsWithKnownFee: number;
  paymentsWithUnknownFee: number;
  effectiveRatePercent: number | null;
  complete: boolean;
};

/**
 * One line per currency, and never a total across them. The backend
 * deliberately does not add sterling to naira, so neither does anything
 * that reads this.
 */
export async function fetchPlatformMargin() {
  return apiRequest<{
    generatedAt: string;
    since: string | null;
    lines: PlatformMarginLine[];
  }>("/admin/payments/margin", { method: "GET" });
}

export async function listAdminConsultationEscrows() {
  return apiRequest<{
    data: AdminConsultationEscrowRow[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }>("/admin/payments/escrows", {
    method: "GET",
  });
}

export async function resolveAdminConsultationEscrow(
  escrowId: string,
  payload: {
    action:
      | "release_to_professional"
      | "refund_patient"
      | "partial_refund"
      | "send_to_review";
    refundAmountCents?: number;
    note?: string;
  },
) {
  return apiRequest<AdminConsultationEscrowRow>(
    `/admin/payments/escrows/${encodeURIComponent(escrowId)}/resolve`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function listAdminTeam(params: {
  search?: string;
  role?: AdminTeamRole | "all";
  isVerified?: boolean;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.role && params.role !== "all") query.set("role", params.role);
  if (params.isVerified !== undefined) query.set("isVerified", String(params.isVerified));
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<AdminTeamResponse>(`/admin/team${suffix}`, {
    method: "GET",
  });
}

export async function inviteAdminTeamMember(payload: InviteAdminTeamMemberPayload) {
  return apiRequest<AdminTeamMember>("/admin/team/invite", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminBookingStatus(
  bookingId: string,
  payload: { status: AdminBookingStatus; reason?: string },
) {
  return apiRequest<AdminBookingDetail>(`/admin/bookings/${bookingId}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function flagAdminBooking(
  bookingId: string,
  payload: { reason?: string } = {},
) {
  return apiRequest<MessageResponse & { flag: AdminBookingFlag }>(
    `/admin/bookings/${bookingId}/flag`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

/**
 * Closes an open flag. "resolved" means the concern was dealt with, "dismissed"
 * means there was nothing to answer for. Either way the professional's held
 * earnings are released.
 */
export async function resolveAdminBookingFlag(
  bookingId: string,
  payload: { action: "resolved" | "dismissed"; note?: string },
) {
  return apiRequest<MessageResponse & { flag: AdminBookingFlag }>(
    `/admin/bookings/${bookingId}/flag/resolve`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function flagAdminReview(
  reviewId: string,
  payload: { reason?: string } = {},
) {
  return apiRequest<MessageResponse>(`/admin/reviews/${reviewId}/flag`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminUserStatus(
  userId: string,
  payload: { isActive: boolean; reason?: string },
) {
  return apiRequest<MessageResponse>(`/admin/users/${userId}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminAccountRole(
  userId: string,
  payload: { role: AdminTeamRole },
) {
  return apiRequest<MessageResponse>(`/admin/users/${userId}/role`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminAccount(userId: string) {
  return apiRequest<MessageResponse>(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}

export async function deleteAdminUser(userId: string) {
  return apiRequest<MessageResponse>(`/admin/patients/${userId}`, {
    method: "DELETE",
  });
}

export async function deleteAdminProfessional(professionalId: string) {
  return apiRequest<MessageResponse>(`/admin/professionals/${professionalId}`, {
    method: "DELETE",
  });
}

export async function deleteAdminOrganization(organizationId: string) {
  return apiRequest<MessageResponse>(`/admin/organizations/${organizationId}`, {
    method: "DELETE",
  });
}

export async function removeAdminBooking(bookingId: string) {
  return apiRequest<MessageResponse>(`/admin/bookings/${bookingId}`, {
    method: "DELETE",
  });
}

export async function removeAdminReview(reviewId: string) {
  return apiRequest<MessageResponse>(`/admin/reviews/${reviewId}`, {
    method: "DELETE",
  });
}

// ---------------------------------------------------------------------------
// Subscription plans, commission rates and the support queue
// ---------------------------------------------------------------------------

export type AdminSubscriptionPlan = {
  id: string;
  planCode: string | null;
  name: string;
  description?: string | null;
  targetUserType: string;
  country: string;
  currency: string;
  monthlyPrice: number;
  monthlyPriceMinor: number | null;
  provider: string;
  stripePriceId: string | null;
  paystackPlanCode: string | null;
  commissionPercentage: string | null;
  features: string[];
  taxInclusive: boolean;
  isActive: boolean;
};

export type AdminCommissionRates = {
  starterFeePercentage: number;
  proFeePercentage: number;
};

export function listAdminSubscriptionPlans(params: {
  country?: string;
  audience?: string;
} = {}) {
  const query = new URLSearchParams();
  if (params.country) query.set("country", params.country);
  if (params.audience) query.set("audience", params.audience);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<AdminSubscriptionPlan[]>(
    `/admin/subscriptions/plans${suffix}`,
    { method: "GET" },
  );
}

export function updateAdminSubscriptionPlan(
  id: string,
  body: Partial<{
    name: string;
    monthlyPriceMinor: number;
    currency: string;
    stripePriceId: string | null;
    paystackPlanCode: string | null;
    features: string[];
    taxInclusive: boolean;
    isActive: boolean;
    /** Required when the change moves what subscribers are charged. */
    confirmPriceChange: boolean;
  }>,
) {
  return apiRequest<AdminSubscriptionPlan>(
    `/admin/subscriptions/plans/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(body) },
  );
}

export function seedAdminSubscriptionPlans() {
  return apiRequest<{ created: string[]; skipped: string[] }>(
    "/admin/subscriptions/plans/seed",
    { method: "POST" },
  );
}

export function getAdminCommissionRates() {
  return apiRequest<AdminCommissionRates>("/admin/subscriptions/commission", {
    method: "GET",
  });
}

export function updateAdminCommissionRates(body: Partial<AdminCommissionRates>) {
  return apiRequest<AdminCommissionRates>("/admin/subscriptions/commission", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function runAdminSubscriptionSweep() {
  return apiRequest<Record<string, unknown>>("/admin/subscriptions/sweep", {
    method: "POST",
  });
}

export function runAdminSubscriptionReconcile() {
  return apiRequest<Record<string, unknown>>("/admin/subscriptions/reconcile", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export type AdminSupportRequest = {
  id: string;
  requesterUserId: string;
  requesterRole: string;
  subject: string;
  body: string;
  category: string;
  status: string;
  priority: "priority" | "standard";
  respondByAt: string | null;
  firstRespondedAt: string | null;
  createdAt: string;
  overdue: boolean;
};

export function listAdminSupportRequests(status?: string) {
  const suffix = status && status !== "all" ? `?status=${status}` : "";
  return apiRequest<AdminSupportRequest[]>(
    `/admin/support/requests${suffix}`,
    { method: "GET" },
  );
}

export function respondToAdminSupportRequest(id: string, message: string) {
  return apiRequest<{ id: string }>(
    `/admin/support/requests/${encodeURIComponent(id)}/respond`,
    { method: "POST", body: JSON.stringify({ message }) },
  );
}

export function closeAdminSupportRequest(id: string) {
  return apiRequest<{ id: string }>(
    `/admin/support/requests/${encodeURIComponent(id)}/close`,
    { method: "POST" },
  );
}

export type LegacyPricingReport = {
  applied: boolean;
  affected: number;
  note?: string;
  plans: Array<{
    planId: string;
    name: string;
    targetUserType: string;
    claimedCurrency: string | null;
    charges: { before: string; after: string; unchanged: boolean };
    willRecord: {
      currency: string;
      monthlyPriceMinor: number;
      monthlyPrice: number;
    };
  }>;
};

/** Dry run unless apply is true. Never writes a change that moves money. */
export function normalizeAdminLegacyPricing(apply = false) {
  return apiRequest<LegacyPricingReport>(
    "/admin/subscriptions/plans/normalize-pricing",
    { method: "POST", body: JSON.stringify({ apply }) },
  );
}

export type AdminTaxRule = {
  ratePercentage: number;
  label: string;
  registered: boolean;
};

export type AdminTaxPolicy = {
  pricesIncludeTax: boolean;
  countries: Record<string, AdminTaxRule>;
  readiness: Array<{ country: string; settled: boolean; reason: string | null }>;
  readyForLiveSales: boolean;
};

export function getAdminTaxPolicy() {
  return apiRequest<AdminTaxPolicy>("/admin/subscriptions/tax", {
    method: "GET",
  });
}

export function updateAdminTaxPolicy(body: {
  pricesIncludeTax?: boolean;
  countries?: Record<string, Partial<AdminTaxRule>>;
}) {
  return apiRequest<AdminTaxPolicy>("/admin/subscriptions/tax", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export type SweepStatus = {
  enabled: boolean;
  schedule: string;
  timeZone: string;
  lastSuccessAt: string | null;
  overdue: boolean;
  lastRun: {
    status: string;
    startedAt: string;
    finishedAt: string | null;
    attempts: number;
    error: string | null;
  } | null;
};

export function getAdminSweepStatus() {
  return apiRequest<SweepStatus>("/admin/subscriptions/sweep-status", {
    method: "GET",
  });
}

export function createAdminSubscriptionPlan(body: {
  planCode?: string;
  targetUserType: string;
  name: string;
  country: string;
  currency: string;
  monthlyPriceMinor: number;
  description?: string;
  features?: string[];
}) {
  return apiRequest<AdminSubscriptionPlan>("/admin/subscriptions/plans", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export type SupportPolicy = {
  priorityResponseHours: number;
  standardResponseHours: number;
};

export function getAdminSupportPolicy() {
  return apiRequest<SupportPolicy>("/admin/support/policy", { method: "GET" });
}

export function updateAdminSupportPolicy(body: Partial<SupportPolicy>) {
  return apiRequest<SupportPolicy>("/admin/support/policy", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/**
 * The referral programme as the business now defines it: rewards funded by the
 * gross margin a referred customer actually generates, rather than paid on
 * signup. Separate from the older `listAdminReferrals` view, which reports the
 * signup-rate model still shown on the Referrals screen.
 */
export type ReferralProcessorName = "stripe" | "paystack";

export type ReferralProcessorRates = {
  provider: ReferralProcessorName;
  /** Percentage of the full payment the processor takes. */
  percentage: number;
  /** Fixed amount per transaction, in minor units. */
  fixedMinor: number;
  /** The most the processor can take on one transaction. Zero means no cap. */
  capMinor: number;
  /** Gross below which the fixed fee is not charged. Zero means always. */
  fixedWaivedBelowMinor: number;
  /**
   * Added to an *estimated* fee, as a percentage of that fee rather than of
   * the transaction. Never applied to a fee the processor reported.
   */
  estimateBufferPercentage: number;
  /** What a chargeback costs, in minor units. */
  disputeFeeMinor: number;
  /** What paying a partner out costs, in minor units. */
  payoutFeeMinor: number;
  /** What this processor charges to issue a refund, in minor units. */
  refundFeeMinor: number;
  /**
   * Whether this processor hands its own fee back on a refund.
   *
   * Both publish that they do not. It is a setting because it is a contract
   * term rather than a law of nature.
   */
  refundReturnsProcessingFee: boolean;
  /** False while these are still the processor's published list price. */
  confirmedAgainstMerchantAgreement: boolean;
};

/** What video costs, per participant minute. */
export type ReferralVideoRates = {
  /** Minor units per participant minute. Zero means video is not costed. */
  perParticipantMinuteMinor: number;
  /**
   * Which quantity the cost is taken from: the provider's published formula
   * (head count times call length) or each participant's connected time.
   */
  billingBasis: "scheduled" | "measured";
  /** That a rate of zero is a finding, not an empty field. */
  zeroIsEvidenceBased?: boolean;
  /** What a recording costs per minute, where one was made. */
  recordingPerMinuteMinor: number;
  /** False while this is still the provider's published list price. */
  confirmedAgainstInvoice: boolean;
};

export type ReferralAiModelRate = {
  /** The model id exactly as it is sent to the provider. */
  model: string;
  inputPerMillionMinor: number;
  cachedInputPerMillionMinor: number;
  outputPerMillionMinor: number;
  /**
   * What audio tokens cost, which the realtime models price well above text.
   * Left at zero they fall back to the text rate, which understates a voice
   * session.
   */
  audioInputPerMillionMinor: number;
  audioOutputPerMillionMinor: number;
  cachedAudioInputPerMillionMinor: number;
  /** For models billed by audio length rather than by token. */
  audioPerMinuteMinor: number;
};

export type ReferralAiRates = {
  models: ReferralAiModelRate[];
  /** False while these are still the provider's published list price. */
  confirmedAgainstInvoice: boolean;
  /** That an empty or zero rate card is a finding, not an empty field. */
  zeroIsEvidenceBased?: boolean;
};

/** Video infrastructure, AI usage, support: the costs beyond the processor. */
export type ReferralDirectCosts = {
  /**
   * Per settled consultation, in minor units.
   *
   * The allowance for what has not been metered. Not charged on a
   * consultation whose video or AI was measured.
   */
  perEventMinor: number;
  /** A further allowance, as a percentage of commission. */
  percentageOfCommission: number;
  video: ReferralVideoRates;
  ai: ReferralAiRates;
};

export type ReferralCostModel = {
  /** One entry per processor this market routes through. */
  processors: ReferralProcessorRates[];
  directCosts: ReferralDirectCosts;
};

/** The rails a market can pay partners out on. */
export type ReferralPayoutProviderName =
  | "paystack_transfer"
  | "stripe_connect"
  | "stripe_global_payouts"
  | "wise"
  | "manual";

export type ReferralPayoutProvider = {
  name: ReferralPayoutProviderName;
  /** What one payout costs, in minor units. Reserved before the money goes. */
  feeMinor: number;
  /** False until the rail is actually approved and built. */
  available: boolean;
  /** False while the fee is still the provider's published list price. */
  confirmedAgainstInvoice: boolean;
};

export type ReferralMarket = {
  countryCode: string;
  currency: string;
  payoutsEnabled: boolean;
  qualifyingWindowDays: number;
  holdingPeriodDays: number;
  marginSharePercentage: number;
  minimumWithdrawalMinor: number;
  /** 0 Sunday to 6 Saturday: the day the weekly payout run falls on. */
  payoutDayOfWeek: number;
  payoutHourUtc: number;
  maxRewardMinor: Record<string, Record<string, number>>;
  costModel: ReferralCostModel | null;
  costModelConfigured: boolean;
  /**
   * Whether every processor's rates have been checked against a statement.
   * A configured market accrues; only a confirmed one may pay.
   */
  costModelConfirmed: boolean;
  /**
   * Whether somebody has reviewed what video and AI cost in this market.
   *
   * Separate from the processor confirmation: a market can have its card
   * rates checked and still have nobody look at the service costs. Reviewed
   * does not mean non-zero - a business may decide these are nil.
   */
  serviceCostsReviewed: boolean;
  /**
   * The rail that pays partners out here, or null where there is none.
   *
   * Null is the honest state for sterling: Stripe Connect pays out a
   * connected account's own balance and a patient or organisation partner
   * has none.
   */
  payoutProvider: ReferralPayoutProvider | null;
  /** What one transfer costs, which a payable balance is already net of. */
  payoutFeeMinor: number;
  /** Why this market may not be switched on. Empty means it may. */
  activationBlockers: string[];
};

export type ReferralProgrammeView = {
  countries: ReferralMarket[];
  /** Which revision of the financial settings these are. */
  version: number;
  updatedAt: string | null;
  updatedByAdminId: string | null;
  levelTitles: Record<string, string>;
  levelRequirements: Array<{
    level: number;
    minReferrals: number;
    minProfessionals: number;
    minOrganisations: number;
  }>;
};

export type ReferralRewardRow = {
  id: string;
  referrerUserId: string;
  referredUserId: string;
  category: string;
  level: number;
  countryCode: string | null;
  currency: string | null;
  status: string;
  maxPotentialMinor: number;
  accruedMinor: number;
  attributableRevenueMinor: number;
  attributableCostMinor: number;
  registeredAt: string;
  qualifiedAt: string | null;
  windowEndsAt: string;
  holdingEndsAt: string | null;
  resolutionReason: string | null;
  fraudRule: string | null;
};

/** Where an event's processing cost came from. */
export type ReferralProcessingBasis = "actual" | "estimated" | "unrated";

/** A single event's cost, itemised rather than totalled. */
export type ReferralDirectCostBasis = "measured" | "allowance" | "none";

export type ReferralCostBreakdown = {
  provider: ReferralProcessorName | null;
  processingBasis: ReferralProcessingBasis;
  processingFeeMinor: number;
  processingBufferMinor: number;
  directServiceCostMinor: number;
  /** Measured from participant minutes, where they were recorded. */
  videoCostMinor: number;
  /** Measured from recorded token counts, where there were any. */
  aiCostMinor: number;
  /** The configured allowance, for whatever is not metered yet. */
  allowanceCostMinor: number;
  /** Whether the direct costs were measured, modelled, or neither. */
  directCostBasis: ReferralDirectCostBasis;
  /** False where no presence events were found for this consultation. */
  videoMetered: boolean;
  /** False where no AI usage was recorded against it. */
  aiMetered: boolean;
  /** Which quantity the video cost was taken from. */
  videoBillingBasis: "scheduled" | "measured";
  /** The participant minutes behind it, for reconciling against an invoice. */
  participantMinutes: number;
  /** A fee the processor charged to issue a refund. */
  refundFeeMinor: number;
  nonRefundableFeeMinor: number;
  disputeFeeMinor: number;
};

export type ReferralLedgerEvent = {
  sourceId: string;
  sourceType: string;
  revenueMinor: number;
  costMinor: number;
  marginMinor: number;
  /**
   * The currency this payment was actually taken in, where the platform
   * recorded one. Absent on older rows, and on sources that record none.
   */
  currency?: string | null;
  settledAt: string;
  breakdown?: ReferralCostBreakdown;
  marginSharedWithAnotherReferral?: boolean;
  reason?: string;
};

export type ReferralRewardBreakdown = ReferralRewardRow & {
  referrer: { id: string; name: string; email: string } | null;
  referred: { id: string; name: string; email: string } | null;
  ledger: {
    marginSharePercentage?: number;
    marginCapMinor?: number;
    unfundedMinor?: number;
    /** Counted margin that is also funding another referral's reward. */
    sharedMarginMinor?: number;
    costModel?: ReferralCostModel | null;
    note?: string;
    counted?: ReferralLedgerEvent[];
    excluded?: ReferralLedgerEvent[];
  } | null;
};

/** One saved revision of the financial settings. */
export type ReferralConfigRevision = {
  id: string;
  version: number;
  changed: boolean;
  adminId: string | null;
  adminEmail: string | null;
  createdAt: string;
  payoutsActivatedFor: string[];
  markets: Array<{
    countryCode: string;
    payoutsEnabled: boolean;
    costModelConfigured: boolean;
    costModelConfirmed: boolean;
  }>;
};

export function getReferralConfigHistory() {
  return apiRequest<ReferralConfigRevision[]>(
    "/admin/referrals/config/history",
    { method: "GET" },
  );
}

export function getReferralProgramme() {
  return apiRequest<ReferralProgrammeView>("/admin/referrals/config", {
    method: "GET",
  });
}

export function saveReferralProgramme(body: {
  config: unknown;
  confirmPayoutActivation?: boolean;
}) {
  return apiRequest<unknown>("/admin/referrals/config", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function listReferralRewards(params: {
  status?: string;
  category?: string;
  countryCode?: string;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  if (params.countryCode) query.set("countryCode", params.countryCode);
  if (params.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiRequest<ReferralRewardRow[]>(`/admin/referrals/rewards${suffix}`, {
    method: "GET",
  });
}

export function getReferralRewardBreakdown(rewardId: string) {
  return apiRequest<ReferralRewardBreakdown>(
    `/admin/referrals/rewards/${rewardId}`,
    { method: "GET" },
  );
}

export type ReferralPayoutBatchRow = {
  id: string;
  countryCode: string;
  currency: string;
  scheduledFor: string;
  status: "prepared" | "empty" | "released" | "cancelled";
  totalDueMinor: string;
  partnerCount: number;
  releasedAt: string | null;
};

export function listReferralPayoutBatches(countryCode?: string) {
  const suffix = countryCode ? `?countryCode=${countryCode}` : "";
  return apiRequest<ReferralPayoutBatchRow[]>(
    `/admin/referrals/payout-batches${suffix}`,
    { method: "GET" },
  );
}

export function reconcileReferralRewards() {
  return apiRequest<{ total: number; refreshed: number; failed: number }>(
    "/admin/referrals/reconcile",
    { method: "POST" },
  );
}

/**
 * Creates the reward records that were never written when someone signed up.
 *
 * Referrals made before the live database had a rewards table have no record
 * at all, and the nightly recalculation only refreshes records that already
 * exist - so they would read zero for ever. Each is attributed as at the
 * referred person's own sign-up date, so the qualifying period covers what
 * they have already done. Safe to run twice.
 */
export function backfillReferralRewards() {
  return apiRequest<{
    considered: number;
    created: number;
    skipped: number;
    refused: number;
    reasons: Record<string, number>;
  }>("/admin/referrals/backfill", { method: "POST" });
}

/** An overpayment: a reward paid before a refund cut the margin behind it. */
export type ReferralAdjustment = {
  id: string;
  referrerUserId: string;
  rewardId: string;
  countryCode: string | null;
  currency: string | null;
  amountMinor: string;
  recoveredMinor: string;
  status: "outstanding" | "recovered" | "written_off";
  reason: "refund_after_payout" | "chargeback_after_payout" | "manual";
  paidMinor: string;
  supportedMinor: string;
  note: string | null;
  resolvedByAdminId: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export function listReferralAdjustments(params: {
  status?: string;
  partnerUserId?: string;
} = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.partnerUserId) query.set("partnerUserId", params.partnerUserId);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<ReferralAdjustment[]>(
    `/admin/referrals/adjustments${suffix}`,
    { method: "GET" },
  );
}

export function writeOffReferralAdjustment(
  adjustmentId: string,
  body: { note: string },
) {
  return apiRequest<ReferralAdjustment>(
    `/admin/referrals/adjustments/${adjustmentId}/write-off`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

/** Which models were actually called, and how much. */
export type ReferralAiUsageReport = {
  from: string;
  to: string;
  totalRequests: number;
  models: Array<{
    model: string;
    requests: number;
    purposes: string[];
    attributedRequests: number;
    unattributedRequests: number;
    inputTokens: number;
    outputTokens: number;
    cachedInputTokens: number;
    audioInputTokens: number;
    audioOutputTokens: number;
    cachedAudioInputTokens: number;
    audioSeconds: number;
  }>;
};

export function getReferralAiUsageReport() {
  return apiRequest<ReferralAiUsageReport>("/admin/referrals/ai-usage-report", {
    method: "GET",
  });
}

/**
 * A consultation room that needs somebody to look at it.
 *
 * Two things reach the queue: a room still in use after it should have
 * closed, and a clinician who ran out of clinical overrides. Neither has
 * moved any money. Answering one records what was found; if a refund or a
 * release is owed, that goes through the escrow tools.
 */
export type ConsultationRoomExceptionKind =
  | "overdue_occupied"
  | "override_ceiling";

export type ConsultationRoomException = {
  id: string;
  consultationId: string;
  kind: ConsultationRoomExceptionKind;
  status: "open" | "resolved";
  detectedAt: string;
  roomClosesAt: string | null;
  overdueMinutes: number;
  whoIsStillThere: "both" | "patient" | "professional" | "nobody" | null;
  professionalUserId: string | null;
  patientUserId: string | null;
  summary: string | null;
  detail: Record<string, unknown> | null;
  resolutionNote: string | null;
  resolvedByUserId: string | null;
  resolvedAt: string | null;
};

export function listAdminRoomExceptions() {
  return apiRequest<ConsultationRoomException[]>(
    "/admin/consultations/room-exceptions",
    { method: "GET" },
  );
}

export function listAdminRoomExceptionsForConsultation(consultationId: string) {
  return apiRequest<ConsultationRoomException[]>(
    `/admin/consultations/${consultationId}/room-exceptions`,
    { method: "GET" },
  );
}

/** The explanation is the record, so the server refuses an empty one. */
export function resolveAdminRoomException(exceptionId: string, note: string) {
  return apiRequest<ConsultationRoomException>(
    `/admin/consultations/room-exceptions/${exceptionId}/resolve`,
    { method: "PATCH", body: JSON.stringify({ note }) },
  );
}

/** The most an administrator can add to a live consultation at once. */
export const MAX_ADMINISTRATIVE_MINUTES = 30;

/**
 * Holds a live consultation open when the clinician has run out of overrides.
 *
 * Charges nobody, leaves the clinician's own allowance untouched, and will
 * not run without a written reason.
 */
export function grantAdministrativeTime(
  consultationId: string,
  minutes: number,
  reason: string,
) {
  return apiRequest<{ id: string; requestedMinutes: number; newEndsAt: string }>(
    `/admin/consultations/${consultationId}/grant-time`,
    { method: "POST", body: JSON.stringify({ minutes, reason }) },
  );
}

/* ==================== EARNING HOLDS ==================== */

export type HeldProfessionalEarning = {
  earningId: string;
  consultationId: string | null;
  professionalUserId: string;
  description: string;
  amountMinor: number;
  currency: string;
  heldAt: string | null;
  heldReason: string | null;
  heldByUserId: string | null;
  wasStatus: string | null;
};

export type HeldEarningsSummary = {
  /** Per currency, never summed across them. */
  totals: Array<{ currency: string; count: number; totalMinor: number }>;
  earnings: HeldProfessionalEarning[];
};

export type PlacedEarningHold = {
  earningId: string;
  consultationId: string | null;
  professionalUserId: string;
  amountMinor: number;
  currency: string;
  wasStatus: string | null;
  /** False when no wallet credit had ever been posted for this earning. */
  creditFound: boolean;
  movedToReservedMinor: number;
  /** What the hold could not reach, because it had already gone. */
  shortfallMinor: number;
};

export type EarningHoldResult = {
  message: string;
  held: PlacedEarningHold[];
  skipped: Array<{ earningId: string; why: string }>;
  notFound: string[];
  shortfalls: PlacedEarningHold[];
};

export type EarningHoldReleaseResult = {
  message: string;
  released: Array<{
    earningId: string;
    restoredTo: string;
    returnedToAvailableMinor: number;
    currency: string;
  }>;
  skipped: Array<{ earningId: string; why: string }>;
};

export function listHeldProfessionalEarnings() {
  return apiRequest<HeldEarningsSummary>("/admin/earnings/held", {
    method: "GET",
  });
}

/**
 * Freezes earnings so they cannot be withdrawn or swept into a payout.
 *
 * Reversible by design, and the server refuses a hold with no reason: the
 * reason is what whoever reviews it later has to work from.
 */
export function holdProfessionalEarnings(earningIds: string[], reason: string) {
  return apiRequest<EarningHoldResult>("/admin/earnings/hold", {
    method: "POST",
    body: JSON.stringify({ earningIds, reason }),
  });
}

/** Lifts a hold and puts the earning and its credit back as they were. */
export function releaseProfessionalEarningHold(
  earningIds: string[],
  note?: string,
) {
  return apiRequest<EarningHoldReleaseResult>("/admin/earnings/hold/release", {
    method: "POST",
    body: JSON.stringify({ earningIds, note }),
  });
}

/* ==================== PAYOUT HOLDS ==================== */

export type HeldPayout = {
  payoutId: string;
  professionalUserId: string;
  amountMinor: number;
  currency: string;
  provider: string;
  status: string;
  providerReference: string | null;
  heldAt: string | null;
  heldReason: string | null;
  heldByUserId: string | null;
  createdAt: string | null;
};

export function listHeldProfessionalPayouts() {
  return apiRequest<HeldPayout[]>("/admin/payouts/held", { method: "GET" });
}

/**
 * Stops a payout that has been raised but not yet sent.
 *
 * The money stays reserved against it: a hold is a pause, not a decision.
 * The server refuses a payout the provider has already accepted, and says
 * so, because at that point it is not ours to stop.
 */
export function holdProfessionalPayout(payoutId: string, reason: string) {
  return apiRequest<{ held: boolean; payoutId: string; note: string }>(
    `/admin/payouts/${encodeURIComponent(payoutId)}/hold`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

/** Lets a held payout go, so the next sweep sends it as it stands. */
export function releaseProfessionalPayoutHold(payoutId: string, reason?: string) {
  return apiRequest<{ released: boolean; payoutId: string; note: string }>(
    `/admin/payouts/${encodeURIComponent(payoutId)}/hold/release`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

/**
 * Ends a held payout and returns the money to available earnings, where the
 * next weekly cycle picks it up. Only reachable on a payout that is already
 * held, so the irreversible step is never the first one taken.
 */
export function cancelProfessionalPayout(payoutId: string, reason: string) {
  return apiRequest<{
    cancelled: boolean;
    payoutId: string;
    returnedToAvailableMinor: number;
    currency: string;
    note: string;
  }>(`/admin/payouts/${encodeURIComponent(payoutId)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/* ==================== OUTSTANDING SETTLEMENTS ==================== */

export type OutstandingSettlement = {
  escrowId: string;
  consultationId: string;
  professionalUserId: string;
  professionalName: string | null;
  professionalEmail: string | null;
  amountMinor: number;
  currency: string;
  escrowStatus: string;
  releasedAt: string | null;
  daysOutstanding: number | null;
  hasConnectedAccount: boolean;
  accountStatus: string | null;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  /** Why Stripe will not take the transfer, in words. */
  blockedOn: string;
};

export type OutstandingSettlementsSummary = {
  /** Per currency, never summed across them. */
  totals: Array<{ currency: string; count: number; totalMinor: number }>;
  settlements: OutstandingSettlement[];
};

/**
 * Consultations settled in our own ledger whose money never reached Stripe.
 *
 * Read-only. Nothing on this path moves money or touches Stripe.
 */
export function listOutstandingSettlements() {
  return apiRequest<OutstandingSettlementsSummary>(
    "/admin/settlements/outstanding",
    { method: "GET" },
  );
}
