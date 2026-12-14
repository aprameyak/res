import axios, { type AxiosError } from "axios";
import type {
  AuthTokens,
  User,
  Resume,
  ResumeListResponse,
  Evaluation,
  EvaluationListResponse,
  CompareResult,
  JobMatch,
} from "@/types/api";

export type {
  AuthTokens,
  User,
  Resume,
  ResumeListResponse,
  Evaluation,
  EvaluationListResponse,
  CompareResult,
  JobMatch,
  CategoryScore,
  Scores,
  BonusPoints,
  Deductions,
  EvaluationStatus,
  ResumeStatus,
  ParsedResume,
  GitHubProfile,
  GitHubRepo,
  GitHubData,
  CategoryDiff,
} from "@/types/api";

export type RegisterPayload = { email: string; password: string; full_name?: string };
export type LoginPayload = { email: string; password: string };
export type ProfileUpdatePayload = { full_name?: string; github_url?: string };
export type JobMatchPayload = {
  resume_id: string;
  job_description: string;
  job_title?: string;
  company?: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshSubscribers.push((token: string) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(api(originalRequest));
          });
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const refreshToken = localStorage.getItem("refresh_token");
        if (!refreshToken) throw new Error("No refresh token");
        const { data } = await axios.post<AuthTokens>(`${BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        });
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("refresh_token", data.refresh_token);
        refreshSubscribers.forEach((cb) => cb(data.access_token));
        refreshSubscribers = [];
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
        }
        return api(originalRequest);
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/login";
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  /** Create an account and return session tokens plus the new user. */
  register: (data: RegisterPayload): Promise<AuthTokens> =>
    api.post<AuthTokens>("/auth/register", data).then((r) => r.data),

  /** Sign in with email and password and return session tokens. */
  login: (data: LoginPayload): Promise<AuthTokens> =>
    api.post<AuthTokens>("/auth/login", data).then((r) => r.data),

  /** End the current session on the server. */
  logout: () => api.post("/auth/logout"),

  /** Load the signed-in user profile. */
  me: (): Promise<User> => api.get<User>("/auth/me").then((r) => r.data),

  /** Update the signed-in user's name or GitHub URL. */
  updateProfile: (data: ProfileUpdatePayload): Promise<User> =>
    api.patch<User>("/auth/me", data).then((r) => r.data),

  /** Request a password reset email for the given address. */
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }),

  /** Set a new password using a reset token. */
  resetPassword: (token: string, new_password: string) =>
    api.post("/auth/reset-password", { token, new_password }),
};

export const resumesApi = {
  /** Upload a resume file and report progress as a percentage. */
  upload: (file: File, onProgress?: (pct: number) => void): Promise<Resume> => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post<Resume>("/resumes/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress && e.total) {
            onProgress(Math.round((e.loaded * 100) / e.total));
          }
        },
      })
      .then((r) => r.data);
  },

  /** Create a resume from builder text. */
  uploadFromBuilder: (content: string, filename = "resume.pdf"): Promise<Resume> =>
    api
      .post<Resume>("/resumes/from-builder", { content, filename })
      .then((r) => r.data),

  /** List the signed-in user's resumes. */
  list: (skip = 0, limit = 50): Promise<ResumeListResponse> =>
    api.get<ResumeListResponse>("/resumes", { params: { skip, limit } }).then((r) => r.data),

  /** Load one resume by id. */
  get: (id: string): Promise<Resume> => api.get<Resume>(`/resumes/${id}`).then((r) => r.data),

  /** Delete one resume by id. */
  delete: (id: string) => api.delete(`/resumes/${id}`),

  /** List evaluations for one resume. */
  getEvaluations: (resumeId: string): Promise<Evaluation[]> =>
    api.get<Evaluation[]>(`/resumes/${resumeId}/evaluations`).then((r) => r.data),
};

export const evaluationsApi = {
  /** List the signed-in user's evaluations. */
  list: (skip = 0, limit = 50): Promise<EvaluationListResponse> =>
    api.get<EvaluationListResponse>("/evaluations", { params: { skip, limit } }).then((r) => r.data),

  /** Load one evaluation by id. */
  get: (id: string): Promise<Evaluation> => api.get<Evaluation>(`/evaluations/${id}`).then((r) => r.data),

  /** Start an evaluation for a resume. */
  trigger: (resumeId: string): Promise<Evaluation> =>
    api.post<Evaluation>(`/evaluations/trigger/${resumeId}`).then((r) => r.data),

  /** Compare two evaluations. */
  compare: (idA: string, idB: string): Promise<CompareResult> =>
    api
      .post<CompareResult>("/evaluations/compare", {
        evaluation_id_a: idA,
        evaluation_id_b: idB,
      })
      .then((r) => r.data),

  /** Score a resume against a job description. */
  jobMatch: (data: JobMatchPayload): Promise<JobMatch> =>
    api.post<JobMatch>("/evaluations/job-match", data).then((r) => r.data),
};

export const reportsApi = {
  /** Download the PDF report for an evaluation. */
  download: async (evaluationId: string, candidateName: string): Promise<void> => {
    const response = await api.get(`/reports/${evaluationId}/download`, {
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `resme_${candidateName.replace(/\s+/g, "_")}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
