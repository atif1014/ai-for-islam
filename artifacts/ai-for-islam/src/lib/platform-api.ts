import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const apiBase = `${import.meta.env.BASE_URL}api/platform`;

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBase}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

const rootApiBase = `${import.meta.env.BASE_URL}api`;

async function rootApiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${rootApiBase}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body as T;
}

export const SKILL_FAMILY_OPTIONS = [
  'Technology & Design',
  'Legal',
  'Finance & Zakat',
  'Education',
  'Health & Medical',
  'Mental Health',
  'Media & Communications',
  'Planning & Environment',
] as const;

export interface ProjectBriefFields {
  problemSummary?: string | null;
  affectedCommunity?: string | null;
  peopleAffectedEstimate?: number | null;
  currentStatus?: 'idea' | 'started' | 'stuck' | 'needs_scaling' | null;
  triedBefore?: string | null;
  helpSkills?: string[] | null;
  hoursPerWeek?: number | null;
  communityBenefit?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  meetingPreference?: 'online' | 'in_person' | 'either' | null;
  timelineUrgency?: string | null;
}

export interface PlatformOverview {
  expertsJoined: number;
  needsPosted: number;
  hoursPledged: number;
  hoursGiven: number;
  problemsTotal: number;
  problemsSolved: number;
  problemsInProgress: number;
  activeProjects: number;
  mentorshipCircles: number;
  mentorshipMatches: number;
  helpOffersAccepted?: number;
  toolsCount?: number;
  directoryVerified?: number;
  directoryTotal?: number;
  categories: Array<{ category: string; count: number }>;
}

export interface AiToolItem {
  id: number;
  name: string;
  url: string;
  category: string;
  description: string;
  departments: string[];
  logoSlug: string | null;
  verifiedAt: string;
  sortOrder: number;
}

export interface DirectoryLinkItem {
  id: number;
  department: string;
  name: string;
  url: string;
  description: string;
  https: boolean;
  statusCode: number | null;
  verified: boolean;
  verifiedAt: string | null;
}

export interface DirectoryStats {
  totalVerified: number;
  totalLinks: number;
  departmentCount: number;
  lastVerifiedAt: string | null;
  departments: Array<{
    department: string;
    verifiedCount: number;
    totalCount: number;
  }>;
}

export interface SystemHealth {
  status: string;
  db: 'connected' | 'error';
  time: string;
  commit: string;
  commitDate: string;
  uptimeSeconds: number;
}

export interface SystemStatus {
  status: string;
  db: 'connected' | 'error';
  time: string;
  uptimeSeconds: number;
  commit: string;
  commitDate: string;
  counts?: {
    experts: number;
    problems: number;
    projects: number;
    helpOffersAccepted?: number;
    mentorshipCircles: number;
    directoryVerified: number;
    directoryTotal: number;
    tools: number;
  };
  lastDirectoryVerification?: string | null;
  error?: string;
}

export interface RecommendedMentor {
  expertId: number;
  memberId?: number | null;
  name: string;
  profession: string;
  location?: string;
  city?: string | null;
  country?: string | null;
  availability?: string;
  pledgedHours?: number;
  category?: string;
  skills: string[];
  score: number;
  reason: string;
}

export interface ClosestMatchItem extends RecommendedMentor {
  locationMatch: 'same_city' | 'same_country' | 'online_only';
  locationLabel: string;
  canMeetInPerson: boolean;
  meetingMode: 'In person or online' | 'Online';
  whyMatch: string[];
}

export interface ProblemSolver {
  id: number;
  problemId: number;
  solverName: string;
  note: string;
}

export interface ProblemItem extends ProjectBriefFields {
  id: number;
  authorName: string;
  organization: string;
  category: string;
  title: string;
  description: string;
  summary: string;
  rootCauses: string[];
  solutionPlan: string[];
  skillsNeeded: string[];
  urgency: 'urgent' | 'soon' | 'flexible';
  status: 'open' | 'in_progress' | 'solved';
  solvers: ProblemSolver[];
  recommendedExperts: RecommendedMentor[];
}

export interface ProblemAnalysis {
  title: string;
  category: string;
  summary: string;
  rootCauses: string[];
  solutionPlan: string[];
  skillsNeeded: string[];
  urgency: 'urgent' | 'soon' | 'flexible';
  recommendedExperts: RecommendedMentor[];
  aiPowered: boolean;
}

export interface ProjectContributor {
  id: number;
  projectId: number;
  memberId?: number | null;
  memberName: string;
  role: 'follower' | 'helper' | 'member';
  note?: string;
  isDemo?: boolean;
}

export interface ProjectItem extends ProjectBriefFields {
  id: number;
  memberId?: number | null;
  ownerName?: string;
  ownerIsDemo?: boolean;
  publicStatus?: 'open' | 'matched_in_progress' | 'completed';
  hasCaseStudy?: boolean;
  title: string;
  tagline: string;
  problemSolved: string;
  teamName: string;
  teamMembers: string[];
  currentMilestone: string;
  techStack: string[];
  progress: number;
  needs: string[];
  category: string;
  followersCount: number;
  status: string;
  contributors: ProjectContributor[];
}

export interface ProjectDetailItem extends ProjectItem {
  isTeamMember: boolean;
  isOwner: boolean;
  recommendedMentors: RecommendedMentor[];
  closestMatches: ClosestMatchItem[];
}

export interface HelpOfferItem {
  id: number;
  direction?: 'offer' | 'invite';
  targetType: 'project' | 'problem' | 'circle';
  targetId: number;
  targetTitle: string;
  targetLink: string;
  helperMemberId: number;
  helperName: string;
  helperIsDemo: boolean;
  helperProfession: string;
  ownerMemberId: number;
  ownerName: string;
  ownerIsDemo: boolean;
  message: string;
  skills: string;
  hoursPerWeek: number | null;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  createdAt: string;
  decidedAt: string | null;
  engagementId?: number | null;
}

export interface HelpOffersResponse {
  incoming: HelpOfferItem[];
  outgoing: HelpOfferItem[];
  pendingIncomingCount: number;
}

export interface NotificationRecord {
  id: number;
  memberId: number;
  kind: string;
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  unreadCount: number;
  notifications: NotificationRecord[];
}

export interface EngagementMeetingItem {
  id: number;
  engagementId: number;
  proposedByMemberId: number;
  proposedByName: string;
  meetingType: 'online' | 'in_person';
  meetingLink: string | null;
  place: string | null;
  city: string | null;
  startsAt: string;
  timezone: string;
  status: 'proposed' | 'confirmed' | 'cancelled' | 'held';
  confirmedByMemberId: number | null;
  confirmedByName: string | null;
  confirmedAt: string | null;
  ownerHeldAt: string | null;
  helperHeldAt: string | null;
  attendees: string[];
  createdAt: string;
}

export interface EngagementUpdateItem {
  id: number;
  engagementId: number;
  meetingId: number | null;
  authorMemberId: number;
  authorName: string;
  authorIsDemo: boolean;
  summary: string;
  nextStep: string;
  createdAt: string;
}

export interface EngagementItem {
  id: number;
  helpOfferId: number | null;
  targetType: 'project' | 'problem' | 'circle';
  targetId: number;
  targetTitle: string;
  targetLink: string;
  ownerMemberId: number;
  ownerName: string;
  ownerIsDemo: boolean;
  helperMemberId: number;
  helperName: string;
  helperIsDemo: boolean;
  helperProfession: string;
  status: 'active' | 'continuing' | 'didnt_work_out' | 'referred' | 'completed';
  contactedAt: string;
  outcome: string | null;
  outcomeReason: 'skills_mismatch' | 'timing' | 'scope_changed' | 'other' | null;
  outcomeNote: string | null;
  referredMemberId: number | null;
  referredName: string | null;
  referredMemberName: string | null;
  viewerRole: 'owner' | 'helper' | 'judge';
  hasConfirmedMeeting: boolean;
  hasHeldMeeting: boolean;
  nextAction: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  meetings: EngagementMeetingItem[];
  updates: EngagementUpdateItem[];
}

export interface UpcomingMeetingItem {
  id: number;
  engagementId: number;
  targetType: string;
  targetId: number;
  targetTitle: string;
  targetLink: string;
  meetingType: 'online' | 'in_person';
  meetingLink: string | null;
  place: string | null;
  city: string | null;
  startsAt: string;
  timezone: string;
  status: string;
  counterpartyName: string;
  ownerName: string;
  helperName: string;
}

export interface PublicActivityEvent {
  id: number;
  type: string;
  targetType: string;
  targetId: number;
  targetLink: string;
  message: string;
  createdAt: string;
}

export interface CaseStudyItem {
  id: number;
  projectId: number;
  projectTitle: string;
  projectTagline: string;
  projectCategory: string;
  projectCity: string | null;
  projectCountry: string | null;
  problem: string;
  mainIssue: string;
  approach: string;
  toolsUsed: string[];
  outcome: string;
  lessonsLearned: string;
  communityImpact: string;
  teamSummary: string;
  timelineSummary: string;
  isDemo: boolean;
  publishedAt: string;
  authors: Array<{ name: string; role: string }>;
  meetingCount: number;
  firstMeetingAt: string | null;
  lastMeetingAt: string | null;
  completedAt: string;
}

export interface MentorshipCircle {
  id: number;
  title: string;
  track: string;
  mentorName: string;
  mentorProfession: string;
  description: string;
  schedule: string;
  capacity: number;
  enrolledCount: number;
  skills: string[];
}

export interface MentorshipApplication {
  id: number;
  circleId: number | null;
  applicantName: string;
  applicantRole: string;
  track: string;
  goals: string;
  matchedMentorName: string;
  matchScore: number;
  matchReason: string;
  sessionRequested: boolean;
  status: string;
  aiPowered?: boolean;
}

// ==================== HOOKS ====================

export function useAiTools(params?: { category?: string; q?: string; limit?: number }) {
  const search = new URLSearchParams();
  if (params?.category && params.category !== 'All') search.set('category', params.category);
  if (params?.q?.trim()) search.set('q', params.q.trim());
  if (params?.limit) search.set('limit', String(params.limit));
  const qs = search.toString();
  return useQuery<{ total: number; tools: AiToolItem[] }>({
    queryKey: ['resources', 'tools', params?.category ?? 'All', params?.q ?? '', params?.limit ?? 0],
    queryFn: () => rootApiJson(`/tools${qs ? `?${qs}` : ''}`),
  });
}

export function useDirectoryStats() {
  return useQuery<DirectoryStats>({
    queryKey: ['resources', 'directory', 'stats'],
    queryFn: () => rootApiJson('/directory/stats'),
  });
}

export function useDirectoryLinks(params?: { department?: string; q?: string }) {
  const search = new URLSearchParams();
  if (params?.department && params.department !== 'All') search.set('department', params.department);
  if (params?.q?.trim()) search.set('q', params.q.trim());
  const qs = search.toString();
  return useQuery<{ total: number; links: DirectoryLinkItem[] }>({
    queryKey: ['resources', 'directory', 'links', params?.department ?? 'All', params?.q ?? ''],
    queryFn: () => rootApiJson(`/directory${qs ? `?${qs}` : ''}`),
  });
}

export function useSystemHealth() {
  return useQuery<SystemHealth>({
    queryKey: ['system', 'health'],
    queryFn: () => rootApiJson('/health'),
    refetchInterval: 30_000,
    retry: false,
  });
}

export function useSystemStatus() {
  return useQuery<SystemStatus>({
    queryKey: ['system', 'status'],
    queryFn: () => rootApiJson('/status'),
    refetchInterval: 30_000,
    retry: false,
  });
}

export function usePlatformOverview() {
  return useQuery<PlatformOverview>({
    queryKey: ['platform', 'overview'],
    queryFn: () => apiJson('/overview'),
  });
}

export function useProblems() {
  return useQuery<ProblemItem[]>({
    queryKey: ['platform', 'problems'],
    queryFn: () => apiJson('/problems'),
  });
}

export function useAnalyzeProblem() {
  return useMutation<ProblemAnalysis, Error, { description: string; organization?: string }>({
    mutationFn: (payload) =>
      apiJson('/problems/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  });
}

export function useCreateProblem() {
  const qc = useQueryClient();
  return useMutation<ProblemItem, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      apiJson('/problems', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'problems'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useTakeOnProblem() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean; solvers: ProblemSolver[] }, Error, { id: number; note?: string }>({
    mutationFn: ({ id, note }) =>
      apiJson(`/problems/${id}/take-on`, { method: 'POST', body: JSON.stringify({ note }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'problems'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useUpdateProblemStatus() {
  const qc = useQueryClient();
  return useMutation<ProblemItem, Error, { id: number; status: 'open' | 'in_progress' | 'solved' }>({
    mutationFn: ({ id, status }) =>
      apiJson(`/problems/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'problems'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useProjects() {
  return useQuery<ProjectItem[]>({
    queryKey: ['platform', 'projects'],
    queryFn: () => apiJson('/projects'),
  });
}

export function useProject(projectId: number | null) {
  return useQuery<ProjectDetailItem>({
    queryKey: ['platform', 'projects', projectId],
    enabled: projectId !== null && Number.isFinite(projectId),
    queryFn: () => apiJson(`/projects/${projectId}`),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation<ProjectItem, Error, { id: number; data: Record<string, unknown> }>({
    mutationFn: ({ id, data }) =>
      apiJson(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects', vars.id] });
    },
  });
}

export function useHelpOffers(enabled = true) {
  return useQuery<HelpOffersResponse>({
    queryKey: ['collaboration', 'help-offers'],
    enabled,
    queryFn: () => rootApiJson('/help-offers'),
  });
}

export function useCreateHelpOffer() {
  const qc = useQueryClient();
  return useMutation<
    HelpOfferItem,
    Error,
    {
      targetType: 'project' | 'problem' | 'circle';
      targetId: number;
      direction?: 'offer' | 'invite';
      expertId?: number;
      helperMemberId?: number;
      message: string;
      skills: string;
      hoursPerWeek?: number | null;
    }
  >({
    mutationFn: (payload) =>
      rootApiJson('/help-offers', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'help-offers'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'activity'] });
      qc.invalidateQueries({ queryKey: ['system', 'status'] });
    },
  });
}

export function useUpdateHelpOfferStatus() {
  const qc = useQueryClient();
  return useMutation<
    HelpOfferItem,
    Error,
    { id: number; status: 'accepted' | 'declined' | 'withdrawn' }
  >({
    mutationFn: ({ id, status }) =>
      rootApiJson(`/help-offers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'help-offers'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'engagements'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'activity'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
      qc.invalidateQueries({ queryKey: ['platform', 'problems'] });
      qc.invalidateQueries({ queryKey: ['platform', 'mentorship'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
      qc.invalidateQueries({ queryKey: ['system', 'status'] });
    },
  });
}

export function useNotifications(enabled = true) {
  return useQuery<NotificationsResponse>({
    queryKey: ['collaboration', 'notifications'],
    enabled,
    queryFn: () => rootApiJson('/notifications'),
    refetchInterval: 20_000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation<NotificationRecord, Error, number>({
    mutationFn: (id) =>
      rootApiJson(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: () =>
      rootApiJson('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
    },
  });
}

// Engagements, Meetings, Updates & Outcomes
export function useEngagements(enabled = true, projectId?: number | null) {
  const qs = projectId ? `?projectId=${projectId}` : '';
  return useQuery<EngagementItem[]>({
    queryKey: ['collaboration', 'engagements', projectId ?? 'all'],
    enabled,
    queryFn: () => rootApiJson(`/engagements${qs}`),
    retry: false,
  });
}

export function useUpcomingMeetings(enabled = true) {
  return useQuery<UpcomingMeetingItem[]>({
    queryKey: ['collaboration', 'upcoming-meetings'],
    enabled,
    queryFn: () => rootApiJson('/meetings/upcoming'),
  });
}

export function useProposeMeeting() {
  const qc = useQueryClient();
  return useMutation<
    EngagementMeetingItem,
    Error,
    {
      engagementId: number;
      meetingType: 'online' | 'in_person';
      meetingLink?: string | null;
      place?: string | null;
      city?: string | null;
      startsAt: string;
      timezone: string;
    }
  >({
    mutationFn: ({ engagementId, ...payload }) =>
      rootApiJson(`/engagements/${engagementId}/meetings`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'engagements'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'upcoming-meetings'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
    },
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  return useMutation<
    EngagementMeetingItem,
    Error,
    {
      engagementId: number;
      meetingId: number;
      action: 'confirm' | 'cancel' | 'mark_held';
      side?: 'owner' | 'helper';
    }
  >({
    mutationFn: ({ engagementId, meetingId, ...payload }) =>
      rootApiJson(`/engagements/${engagementId}/meetings/${meetingId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'engagements'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'upcoming-meetings'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'notifications'] });
    },
  });
}

export function useCreateEngagementUpdate() {
  const qc = useQueryClient();
  return useMutation<
    EngagementUpdateItem,
    Error,
    { engagementId: number; meetingId?: number | null; summary: string; nextStep: string }
  >({
    mutationFn: ({ engagementId, ...payload }) =>
      rootApiJson(`/engagements/${engagementId}/updates`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'engagements'] });
    },
  });
}

export function useSetEngagementOutcome() {
  const qc = useQueryClient();
  return useMutation<
    EngagementItem,
    Error,
    {
      engagementId: number;
      status: 'continuing' | 'didnt_work_out' | 'referred' | 'completed';
      outcomeReason?: 'skills_mismatch' | 'timing' | 'scope_changed' | 'other' | null;
      outcomeNote?: string | null;
      referredMemberId?: number | null;
      referredName?: string | null;
    }
  >({
    mutationFn: ({ engagementId, ...payload }) =>
      rootApiJson(`/engagements/${engagementId}/outcome`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'engagements'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'activity'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
    },
  });
}

// Public Activity & Case Studies
export function usePublicActivity(limit = 15, type = 'all') {
  const search = new URLSearchParams({ limit: String(limit) });
  if (type && type !== 'all') search.set('type', type);
  return useQuery<PublicActivityEvent[]>({
    queryKey: ['collaboration', 'activity', limit, type],
    queryFn: () => rootApiJson(`/activity?${search.toString()}`),
  });
}

export function useCaseStudies() {
  return useQuery<CaseStudyItem[]>({
    queryKey: ['collaboration', 'case-studies'],
    queryFn: () => rootApiJson('/case-studies'),
  });
}

export function useProjectCaseStudy(projectId: number | null) {
  return useQuery<CaseStudyItem>({
    queryKey: ['collaboration', 'case-studies', projectId],
    enabled: projectId !== null && Number.isFinite(projectId),
    queryFn: () => rootApiJson(`/projects/${projectId}/case-study`),
    retry: false,
  });
}

export function usePublishCaseStudy() {
  const qc = useQueryClient();
  return useMutation<
    CaseStudyItem,
    Error,
    {
      projectId: number;
      problem: string;
      mainIssue: string;
      approach: string;
      toolsUsed: string[];
      outcome: string;
      lessonsLearned: string;
      communityImpact: string;
      teamSummary: string;
      timelineSummary: string;
    }
  >({
    mutationFn: ({ projectId, ...payload }) =>
      rootApiJson(`/projects/${projectId}/case-study`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['collaboration', 'case-studies'] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'case-studies', vars.projectId] });
      qc.invalidateQueries({ queryKey: ['collaboration', 'activity'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects', vars.projectId] });
    },
  });
}

export function useResetDemoData() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean; resetAt: string }, Error, void>({
    mutationFn: () => rootApiJson('/demo/reset', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useProjectMentors(projectId: number | null) {
  return useQuery<ClosestMatchItem[]>({
    queryKey: ['platform', 'projects', projectId, 'mentors'],
    enabled: projectId !== null,
    queryFn: () => apiJson(`/projects/${projectId}/mentors`),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation<ProjectItem, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      apiJson('/projects', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useEngageProject() {
  const qc = useQueryClient();
  return useMutation<ProjectItem, Error, { id: number; role: 'follower' | 'helper' | 'member'; note?: string }>({
    mutationFn: ({ id, role, note }) =>
      apiJson(`/projects/${id}/engage`, { method: 'POST', body: JSON.stringify({ role, note }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useMentorshipCircles() {
  return useQuery<MentorshipCircle[]>({
    queryKey: ['platform', 'mentorship', 'circles'],
    queryFn: () => apiJson('/mentorship/circles'),
  });
}

export function useMentorshipApplications() {
  return useQuery<MentorshipApplication[]>({
    queryKey: ['platform', 'mentorship', 'applications'],
    queryFn: () => apiJson('/mentorship/applications'),
  });
}

export function useApplyMentorship() {
  const qc = useQueryClient();
  return useMutation<
    MentorshipApplication,
    Error,
    { applicantRole: string; track: string; goals: string; circleId?: number | null }
  >({
    mutationFn: (payload) =>
      apiJson('/mentorship/apply', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'mentorship'] });
      qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
    },
  });
}

export function useRequestMentorshipSession() {
  const qc = useQueryClient();
  return useMutation<MentorshipApplication, Error, number>({
    mutationFn: (id) => apiJson(`/mentorship/applications/${id}/session`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platform', 'mentorship'] });
    },
  });
}

// ==================== TIER 3: ROLES, ONBOARDING & ROLE HOMES ====================
export interface OrgTeamMemberItem {
  id: number;
  organizationId: number;
  name: string;
  role: string;
  email: string | null;
}

export interface OrganizationProfile {
  id: number;
  ownerMemberId: number;
  name: string;
  orgType: string;
  city: string;
  country: string;
  website: string | null;
  leadName: string;
  leadRole: string;
  description: string;
  isDemo: boolean;
  teamMembers: OrgTeamMemberItem[];
}

export interface MyProfileData {
  id: number;
  clerkId: string;
  email: string;
  name: string;
  role: 'organization' | 'expert' | 'student' | null;
  schoolOrMsa: string | null;
  fieldOfStudy: string | null;
  interests: string[];
  city: string | null;
  country: string | null;
  isDemo: boolean;
  isJudge: boolean;
  needsOnboarding: boolean;
  landingPath: string;
  organization: OrganizationProfile | null;
  expertProfile: {
    id: number;
    name: string;
    profession: string;
    location: string;
    availability: string;
    skills: string[];
  } | null;
}

export function useMyProfile(enabled = true) {
  return useQuery<MyProfileData>({
    queryKey: ['me', 'profile'],
    queryFn: () => rootApiJson('/me/profile'),
    enabled,
  });
}

export function useCompleteOnboarding() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean; role: string; landingPath: string }, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      rootApiJson('/onboarding', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'profile'] });
      qc.invalidateQueries({ queryKey: ['org', 'home'] });
      qc.invalidateQueries({ queryKey: ['expert', 'home'] });
    },
  });
}

export interface OrgHomeData {
  organization: OrganizationProfile | null;
  projects: Array<
    ProjectItem & {
      topMatches: Array<ClosestMatchItem & { pendingInviteId: number | null }>;
      pendingOffersCount: number;
      engagementsCount: number;
    }
  >;
  upcomingMeetings: Array<{
    id: number;
    startsAt: string;
    meetingType: string;
    projectTitle: string;
    projectId: number | null;
    helperName: string;
  }>;
  pendingRequestsCount: number;
  pendingInvitesCount: number;
  activeEngagementsCount: number;
}

export function useOrgHome(enabled = true) {
  return useQuery<OrgHomeData>({
    queryKey: ['org', 'home'],
    queryFn: () => rootApiJson('/org/home'),
    enabled,
  });
}

export function useAddOrgTeamMember() {
  const qc = useQueryClient();
  return useMutation<OrgTeamMemberItem, Error, { name: string; role: string; email?: string | null }>({
    mutationFn: (payload) =>
      rootApiJson('/org/team-members', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org', 'home'] });
      qc.invalidateQueries({ queryKey: ['me', 'profile'] });
    },
  });
}

export function useDeleteOrgTeamMember() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean }, Error, number>({
    mutationFn: (id) => rootApiJson(`/org/team-members/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org', 'home'] });
      qc.invalidateQueries({ queryKey: ['me', 'profile'] });
    },
  });
}

export interface ExpertHomeData {
  expertProfile: {
    id: number;
    name: string;
    profession: string;
    location: string;
    availability: string;
    skills: string[];
  } | null;
  matchedNeeds: Array<{
    id: number;
    title: string;
    tagline: string;
    category: string;
    teamName: string;
    city: string | null;
    country: string | null;
    hoursPerWeek: number | null;
    score: number;
    whyMatch: string[];
  }>;
  pendingInvites: Array<{
    id: number;
    targetType: string;
    targetId: number;
    targetTitle: string;
    message: string;
    skills: string;
    hoursPerWeek: number | null;
  }>;
  myOffersCount: number;
  engagementsCount: number;
  upcomingMeetings: Array<{
    id: number;
    startsAt: string;
    meetingType: string;
    projectTitle: string;
    projectId: number | null;
  }>;
  ledProjects: Array<{
    id: number;
    title: string;
    teamName: string;
    status: string;
    contributors: Array<{ id: number; memberName: string; role: string }>;
    volunteerRoles: Array<{ id: number; title: string; status: string }>;
  }>;
}

export function useExpertHome(enabled = true) {
  return useQuery<ExpertHomeData>({
    queryKey: ['expert', 'home'],
    queryFn: () => rootApiJson('/expert/home'),
    enabled,
  });
}

// ==================== TIER 4: COMMUNITY FEED, VOLUNTEER ROLES & WORKSHOPS ====================
export interface FeedReplyItem {
  id: number;
  postId: number;
  body: string;
  createdAt: string;
  authorName: string;
  authorRole: string;
  authorIsDemo: boolean;
}

export interface FeedPostItem {
  id: number;
  body: string;
  isDemo: boolean;
  createdAt: string;
  authorName: string;
  authorRole: string;
  authorIsDemo: boolean;
  likesCount: number;
  likedByMe: boolean;
  replies: FeedReplyItem[];
}

export function useFeedPosts() {
  return useQuery<FeedPostItem[]>({
    queryKey: ['community', 'feed'],
    queryFn: () => rootApiJson('/feed'),
  });
}

export function useCreateFeedPost() {
  const qc = useQueryClient();
  return useMutation<FeedPostItem, Error, string>({
    mutationFn: (body) => rootApiJson('/feed', { method: 'POST', body: JSON.stringify({ body }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community', 'feed'] }),
  });
}

export function useToggleFeedLike() {
  const qc = useQueryClient();
  return useMutation<{ liked: boolean; likesCount: number }, Error, number>({
    mutationFn: (postId) => rootApiJson(`/feed/${postId}/like`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community', 'feed'] }),
  });
}

export function useCreateFeedReply() {
  const qc = useQueryClient();
  return useMutation<FeedReplyItem, Error, { postId: number; body: string }>({
    mutationFn: ({ postId, body }) =>
      rootApiJson(`/feed/${postId}/replies`, { method: 'POST', body: JSON.stringify({ body }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community', 'feed'] }),
  });
}

export interface VolunteerApplicationItem {
  id: number;
  roleId: number;
  applicantMemberId: number;
  applicantName: string;
  applicantSchool: string | null;
  applicantField: string | null;
  message: string;
  status: string;
  createdAt: string;
}

export interface VolunteerRoleItem {
  id: number;
  projectId: number;
  projectTitle: string;
  posterName: string;
  title: string;
  description: string;
  skills: string[];
  hoursPerWeek: number;
  format: string;
  city: string | null;
  status: string;
  isDemo: boolean;
  applicationsCount: number;
  myApplication: { id: number; status: string } | null;
  canManage: boolean;
  applications: VolunteerApplicationItem[];
}

export function useVolunteerRoles(projectId?: number | null) {
  return useQuery<VolunteerRoleItem[]>({
    queryKey: ['volunteer-roles', projectId ?? 'all'],
    queryFn: () => rootApiJson(projectId ? `/volunteer-roles?projectId=${projectId}` : '/volunteer-roles'),
  });
}

export function useCreateVolunteerRole() {
  const qc = useQueryClient();
  return useMutation<
    VolunteerRoleItem,
    Error,
    {
      projectId: number;
      title: string;
      description: string;
      skills: string[];
      hoursPerWeek: number;
      format: 'online' | 'in_person' | 'either';
      city?: string | null;
    }
  >({
    mutationFn: (payload) =>
      rootApiJson('/volunteer-roles', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['volunteer-roles'] });
      qc.invalidateQueries({ queryKey: ['expert', 'home'] });
    },
  });
}

export function useApplyVolunteerRole() {
  const qc = useQueryClient();
  return useMutation<unknown, Error, { roleId: number; message: string }>({
    mutationFn: ({ roleId, message }) =>
      rootApiJson(`/volunteer-roles/${roleId}/apply`, { method: 'POST', body: JSON.stringify({ message }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['volunteer-roles'] }),
  });
}

export function useDecideVolunteerApplication() {
  const qc = useQueryClient();
  return useMutation<unknown, Error, { applicationId: number; status: 'accepted' | 'declined' }>({
    mutationFn: ({ applicationId, status }) =>
      rootApiJson(`/volunteer-applications/${applicationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['volunteer-roles'] });
      qc.invalidateQueries({ queryKey: ['platform', 'projects'] });
    },
  });
}

export interface WorkshopItem {
  id: number;
  title: string;
  provider: string;
  format: string;
  city: string | null;
  startsAt: string | null;
  selfPaced: boolean;
  url: string;
  description: string;
  isDemo: boolean;
}

export function useWorkshops() {
  return useQuery<WorkshopItem[]>({
    queryKey: ['workshops'],
    queryFn: () => rootApiJson('/workshops'),
  });
}

export function useCreateWorkshop() {
  const qc = useQueryClient();
  return useMutation<WorkshopItem, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      rootApiJson('/workshops', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  });
}
