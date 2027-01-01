"use client";
import {
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { resumesApi, type ResumeListResponse } from "@/lib/api";

export function useResumes(): UseQueryResult<ResumeListResponse> {
  return useQuery({
    queryKey: ["resumes"],
    queryFn: () => resumesApi.list(),
  });
}
