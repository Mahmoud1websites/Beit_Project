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

export type AssignedJobsQuery = z.infer<typeof assignedJobsQuerySchema>;
