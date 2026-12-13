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

export interface RecommendedMentor {
  expertId: number;
  name: string;
  profession: string;
  location?: string;
  category?: string;
  skills: string[];
  score: number;
  reason: string;
}

export interface ProblemSolver {
  id: number;
  problemId: number;
  solverName: string;
  note: string;
}

export interface ProblemItem {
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
  note: string;
  isDemo?: boolean;
}

export interface ProjectItem {
  id: number;
  memberId?: number | null;
  ownerName?: string;
  ownerIsDemo?: boolean;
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
  recommendedMentors: RecommendedMentor[];
}

export interface HelpOfferItem {
  id: number;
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
  return useQuery<RecommendedMentor[]>({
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
