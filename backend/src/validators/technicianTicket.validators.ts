import { z } from "zod";

export const assignedJobsQuerySchema = z
  .object({
    group: z.enum(["active", "completed", "all"]).default("active"),
    filter: z
      .enum(["assigned", "in_progress", "reopened", "completed_this_month"])
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .superRefine(({ page, limit }, context) => {
    if (!Number.isSafeInteger((page - 1) * limit)) {
      context.addIssue({
        code: "custom",
        message: "Page offset is too large",
        path: ["page"],
      });
    }
  });

export const technicianTicketIdParamsSchema = z.object({
  id: z.string().uuid("Ticket id must be a valid UUID"),
});

export const technicianTicketTransitionSchema = z.object({
  status: z.enum(["in_progress", "resolved"]),
  note: z.string().trim().max(1000).optional(),
  repairCost: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().finite().positive().max(99999999).optional()
  ),
}).superRefine((input, context) => {
  if (input.status === "resolved" && input.repairCost === undefined) {
    context.addIssue({
      code: "custom",
      message: "Repair cost is required to resolve a job",
      path: ["repairCost"],
    });
  }
  if (input.status === "in_progress" && input.repairCost !== undefined) {
    context.addIssue({
      code: "custom",
      message: "Repair cost can only be recorded when resolving a job",
      path: ["repairCost"],
    });
  }
});

export type AssignedJobsQuery = z.infer<typeof assignedJobsQuerySchema>;
export type TechnicianTicketTransition = z.infer<
  typeof technicianTicketTransitionSchema
>;
