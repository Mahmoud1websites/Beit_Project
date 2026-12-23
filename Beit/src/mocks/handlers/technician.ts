import { http, HttpResponse } from "msw";
import type {
  JobDetail,
  JobGroup,
  JobListItem,
  JobQuickFilter,
  JobSummary,
} from "../../features/jobs/types";

const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 60 * 60 * 1000).toISOString();
const demoPhoto = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#dbeafe"/><path d="M0 380 160 220l110 110 120-150 250 250v50H0z" fill="#0d7a6c"/><circle cx="470" cy="105" r="44" fill="#fbbf24"/></svg>'
)}`;

const ids = {
  heater: "11111111-1111-4111-8111-111111111101",
  airConditioner: "22222222-2222-4222-8222-222222222202",
  window: "33333333-3333-4333-8333-333333333303",
  hallwayLight: "44444444-4444-4444-8444-444444444404",
} as const;

const jobList: JobListItem[] = [
  {
    id: ids.heater,
    title: "Water heater is not heating",
    status: "assigned",
    priority: "urgent",
    categoryName: "Plumbing",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    thumbnail: demoPhoto,
    assignedAt: hoursAgo(3),
    createdAt: hoursAgo(5),
  },
  {
    id: ids.airConditioner,
    title: "Air conditioner makes a loud noise",
    status: "in_progress",
    priority: "high",
    categoryName: "Electrical",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    thumbnail: demoPhoto,
    assignedAt: hoursAgo(22),
    createdAt: hoursAgo(28),
  },
  {
    id: ids.window,
    title: "Bedroom window does not close",
    status: "reopened",
    priority: "medium",
    categoryName: "Doors & Windows",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    thumbnail: demoPhoto,
    assignedAt: hoursAgo(50),
    createdAt: hoursAgo(72),
  },
  {
    id: ids.hallwayLight,
    title: "Hallway light bulb is broken",
    status: "resolved",
    priority: "low",
    categoryName: "Electrical",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    thumbnail: demoPhoto,
    assignedAt: hoursAgo(90),
    createdAt: hoursAgo(96),
  },
];

const jobDetails: Record<string, JobDetail> = {
  [ids.heater]: {
    id: ids.heater,
    title: "Water heater is not heating",
    description:
      "The water heater stopped producing hot water this morning. Please inspect the heater and its electrical connection.",
    status: "assigned",
    priority: "urgent",
    categoryName: "Plumbing",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    tenant: { fullName: "Test Tenant", phone: "+96170123456" },
    repairCost: null,
    assignedAt: hoursAgo(3),
    resolvedAt: null,
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(3),
    images: [{ id: "image-heater-before", url: demoPhoto, type: "before" }],
    history: [
      {
        oldStatus: "open",
        newStatus: "assigned",
        note: null,
        changedAt: hoursAgo(3),
        changedByName: "Rami Mansour",
        changedByRole: "landlord",
      },
    ],
    allowedTransitions: ["in_progress"],
    lastReopenReason: null,
  },
  [ids.airConditioner]: {
    id: ids.airConditioner,
    title: "Air conditioner makes a loud noise",
    description:
      "The air conditioner in the bedroom makes a loud rattling noise when it starts.",
    status: "in_progress",
    priority: "high",
    categoryName: "Electrical",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    tenant: { fullName: "Test Tenant", phone: "+96170123456" },
    repairCost: null,
    assignedAt: hoursAgo(22),
    resolvedAt: null,
    createdAt: hoursAgo(28),
    updatedAt: hoursAgo(2),
    images: [{ id: "image-ac-before", url: demoPhoto, type: "before" }],
    history: [
      {
        oldStatus: "open",
        newStatus: "assigned",
        note: null,
        changedAt: hoursAgo(22),
        changedByName: "Rami Mansour",
        changedByRole: "landlord",
      },
      {
        oldStatus: "assigned",
        newStatus: "in_progress",
        note: "Started inspecting the unit.",
        changedAt: hoursAgo(2),
        changedByName: "Test Technician",
        changedByRole: "technician",
      },
    ],
    allowedTransitions: ["resolved"],
    lastReopenReason: null,
  },
  [ids.window]: {
    id: ids.window,
    title: "Bedroom window does not close",
    description:
      "The bedroom window does not close completely and lets in outside air.",
    status: "reopened",
    priority: "medium",
    categoryName: "Doors & Windows",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    tenant: { fullName: "Test Tenant", phone: "+96170123456" },
    repairCost: 0,
    assignedAt: hoursAgo(50),
    resolvedAt: null,
    createdAt: hoursAgo(72),
    updatedAt: hoursAgo(4),
    images: [{ id: "image-window-before", url: demoPhoto, type: "before" }],
    history: [
      {
        oldStatus: "open",
        newStatus: "assigned",
        note: null,
        changedAt: hoursAgo(50),
        changedByName: "Rami Mansour",
        changedByRole: "landlord",
      },
      {
        oldStatus: "resolved",
        newStatus: "reopened",
        note: "It still does not close completely.",
        changedAt: hoursAgo(4),
        changedByName: "Test Tenant",
        changedByRole: "tenant",
      },
    ],
    allowedTransitions: ["in_progress"],
    lastReopenReason: "It still does not close completely.",
  },
  [ids.hallwayLight]: {
    id: ids.hallwayLight,
    title: "Hallway light bulb is broken",
    description: "The hallway light bulb is broken and needs replacement.",
    status: "resolved",
    priority: "low",
    categoryName: "Electrical",
    unitNumber: "3A",
    floor: 3,
    buildingName: "Hamra Residence",
    address: "Hamra Street 12",
    city: "Beirut",
    tenant: { fullName: "Test Tenant", phone: "+96170123456" },
    repairCost: 15.5,
    assignedAt: hoursAgo(90),
    resolvedAt: hoursAgo(12),
    createdAt: hoursAgo(96),
    updatedAt: hoursAgo(12),
    images: [
      { id: "image-light-before", url: demoPhoto, type: "before" },
      { id: "image-light-after", url: demoPhoto, type: "after" },
    ],
    history: [
      {
        oldStatus: "open",
        newStatus: "assigned",
        note: null,
        changedAt: hoursAgo(90),
        changedByName: "Rami Mansour",
        changedByRole: "landlord",
      },
      {
        oldStatus: "in_progress",
        newStatus: "resolved",
        note: "Replaced the bulb and tested the light.",
        changedAt: hoursAgo(12),
        changedByName: "Test Technician",
        changedByRole: "technician",
      },
    ],
    allowedTransitions: [],
    lastReopenReason: null,
  },
};

const summary: JobSummary = {
  assigned: 1,
  inProgress: 1,
  reopened: 1,
  completedThisMonth: 1,
};

function isJobGroup(value: string | null): value is JobGroup {
  return value === "active" || value === "completed" || value === "all";
}

function isJobQuickFilter(value: string | null): value is JobQuickFilter {
  return (
    value === "assigned" ||
    value === "in_progress" ||
    value === "reopened" ||
    value === "completed_this_month"
  );
}

function isInGroup(job: JobListItem, group: JobGroup): boolean {
  if (group === "all") return true;
  if (group === "active") {
    return ["assigned", "in_progress", "reopened"].includes(job.status);
  }
  return ["resolved", "closed"].includes(job.status);
}

function isQuickFilterMatch(
  job: JobListItem,
  filter: JobQuickFilter | null
): boolean {
  if (filter === null) return true;
  if (filter !== "completed_this_month") return job.status === filter;

  const detail = jobDetails[job.id];
  if (!detail?.resolvedAt || !["resolved", "closed"].includes(job.status)) {
    return false;
  }
  const resolvedAt = new Date(detail.resolvedAt);
  const nowDate = new Date();
  return (
    resolvedAt.getFullYear() === nowDate.getFullYear() &&
    resolvedAt.getMonth() === nowDate.getMonth()
  );
}

export const technicianHandlers = [
  http.get("*/api/tickets/assigned", ({ request }) => {
    const url = new URL(request.url);
    const rawGroup = url.searchParams.get("group");
    const rawFilter = url.searchParams.get("filter");
    const group = isJobGroup(rawGroup) ? rawGroup : "active";
    const filter = isJobQuickFilter(rawFilter) ? rawFilter : null;
    const pageValue = Number(url.searchParams.get("page") ?? "1");
    const limitValue = Number(url.searchParams.get("limit") ?? "10");

    if (
      !Number.isSafeInteger(pageValue) ||
      pageValue < 1 ||
      !Number.isSafeInteger(limitValue) ||
      limitValue < 1 ||
      limitValue > 50
    ) {
      return HttpResponse.json(
        {
          success: false,
          code: "VALIDATION_ERROR",
          message: "Invalid jobs pagination query",
        },
        { status: 400 }
      );
    }

    const effectiveGroup =
      filter === "completed_this_month" ? "completed" : group;
    const filtered = jobList.filter(
      (job) =>
        isInGroup(job, effectiveGroup) && isQuickFilterMatch(job, filter)
    );
    const offset = (pageValue - 1) * limitValue;
    const items = filtered.slice(offset, offset + limitValue);

    return HttpResponse.json({
      success: true,
      message: "OK",
      data: items,
      meta: {
        page: pageValue,
        limit: limitValue,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limitValue),
      },
    });
  }),
  http.get("*/api/tickets/assigned/summary", () =>
    HttpResponse.json({ success: true, message: "OK", data: summary })
  ),
  http.get("*/api/tickets/assigned/:id", ({ params }) => {
    const id = typeof params.id === "string" ? params.id : "";
    const detail = jobDetails[id];
    if (!detail) {
      return HttpResponse.json(
        {
          success: false,
          code: "NOT_FOUND",
          message: "Ticket not found",
        },
        { status: 404 }
      );
    }
    return HttpResponse.json({ success: true, message: "OK", data: detail });
  }),
];
