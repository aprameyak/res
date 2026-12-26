"use client";
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";
import { resumesApi, type Evaluation, type Resume, type ResumeListResponse } from "@/lib/api";
import { toast } from "sonner";

export function useResumes(): UseQueryResult<ResumeListResponse> {
  return useQuery({
    queryKey: ["resumes"],
    queryFn: () => resumesApi.list(),
  });
}

export function useResume(id: string): UseQueryResult<Resume> {
  return useQuery({
    queryKey: ["resumes", id],
    queryFn: () => resumesApi.get(id),
    enabled: !!id,
  });
}

export function useResumeEvaluations(resumeId: string): UseQueryResult<Evaluation[]> {
  return useQuery({
    queryKey: ["resumes", resumeId, "evaluations"],
    queryFn: () => resumesApi.getEvaluations(resumeId),
    enabled: !!resumeId,
  });
}

export function useDeleteResume(): UseMutationResult<unknown, Error, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resumesApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume deleted");
    },
    onError: () => {
      toast.error("Failed to delete resume");
    },
  });
}
