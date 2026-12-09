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
  categories: Array<{ category: string; count: number }>;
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
  memberName: string;
  role: 'follower' | 'helper' | 'member';
  note: string;
}

export interface ProjectItem {
  id: number;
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
