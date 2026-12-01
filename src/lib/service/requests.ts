import { readJson, shortId, writeJson } from "@/lib/growth/store";

/** Requests for the made-for-you service. */
export const REQUEST_STATUSES = ["new", "contacted", "in_progress", "delivered", "cancelled"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type ServiceRequest = {
  id: string;
  name: string;
  phone: string;
  email: string;
  occasion: string;
  eventDate: string;
  language: string;
  format: "video" | "pdf" | "both";
  names: string;
  details: string;
  templateId: string;
  photos: string[];
  consentText: string;
  status: RequestStatus;
  note: string;
  createdAt: number;
  updatedAt: number;
};

const FILE = "requests.json";
export const getRequests = () => readJson<ServiceRequest[]>(FILE, []);

export function addRequest(r: Omit<ServiceRequest, "id" | "status" | "note" | "createdAt" | "updatedAt">): ServiceRequest {
  const now = Date.now();
  const full: ServiceRequest = { ...r, id: shortId(8), status: "new", note: "", createdAt: now, updatedAt: now };
  writeJson(FILE, [full, ...getRequests()]);
  return full;
}

export function updateRequest(id: string, patch: { status?: RequestStatus; note?: string }) {
  const all = getRequests();
  const r = all.find((x) => x.id === id);
  if (!r) return undefined;
  Object.assign(r, patch, { updatedAt: Date.now() });
  writeJson(FILE, all);
  return r;
}
