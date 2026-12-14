"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { evaluationsApi } from "@/lib/api";
import { toast } from "sonner";

/**
 * Load the signed-in user's evaluations.
 * @returns {import("@tanstack/react-query").UseQueryResult} Evaluation list query.
 */
export function useEvaluations() {
  return useQuery({
    queryKey: ["evaluations"],
    queryFn: () => evaluationsApi.list(),
  });
}

/**
 * Load one evaluation and poll while it is still running.
 * @param {string} id Evaluation id.
 * @returns {import("@tanstack/react-query").UseQueryResult} Evaluation query.
 */
export function useEvaluation(id: string) {
  return useQuery({
    queryKey: ["evaluations", id],
    queryFn: () => evaluationsApi.get(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "pending" || status === "processing") return 3000;
      return false;
    },
  });
}

/**
 * Start an evaluation for a resume id.
 * @returns {import("@tanstack/react-query").UseMutationResult} Trigger mutation.
 */
export function useTriggerEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: evaluationsApi.trigger,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["evaluations"] });
      toast.success("Evaluation started");
    },
    onError: () => {
      toast.error("Failed to trigger evaluation");
    },
  });
}

/**
 * Compare two evaluations by id.
 * @returns {import("@tanstack/react-query").UseMutationResult} Compare mutation.
 */
export function useCompare() {
  return useMutation({
    mutationFn: ({ idA, idB }: { idA: string; idB: string }) =>
      evaluationsApi.compare(idA, idB),
    onError: () => {
      toast.error("Comparison failed");
    },
  });
}

/**
 * Score a resume against a job description.
 * @returns {import("@tanstack/react-query").UseMutationResult} Job match mutation.
 */
export function useJobMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: evaluationsApi.jobMatch,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["evaluations"] });
      toast.success("Job match analysis started");
    },
    onError: () => {
      toast.error("Job match failed");
    },
  });
}
