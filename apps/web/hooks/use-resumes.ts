"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resumesApi } from "@/lib/api";
import { toast } from "sonner";

/**
 * Load the signed-in user's resume list.
 * @returns {import("@tanstack/react-query").UseQueryResult} Resume list query.
 */
export function useResumes() {
  return useQuery({
    queryKey: ["resumes"],
    queryFn: () => resumesApi.list(),
  });
}

/**
 * Load one resume.
 * @param {string} id Resume id.
 * @returns {import("@tanstack/react-query").UseQueryResult} Resume query.
 */
export function useResume(id: string) {
  return useQuery({
    queryKey: ["resumes", id],
    queryFn: () => resumesApi.get(id),
    enabled: !!id,
  });
}

/**
 * Load evaluations for one resume.
 * @param {string} resumeId Resume id.
 * @returns {import("@tanstack/react-query").UseQueryResult} Evaluation list query.
 */
export function useResumeEvaluations(resumeId: string) {
  return useQuery({
    queryKey: ["resumes", resumeId, "evaluations"],
    queryFn: () => resumesApi.getEvaluations(resumeId),
    enabled: !!resumeId,
  });
}

/**
 * Delete a resume and refresh the resume list.
 * @returns {import("@tanstack/react-query").UseMutationResult} Delete mutation.
 */
export function useDeleteResume() {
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
