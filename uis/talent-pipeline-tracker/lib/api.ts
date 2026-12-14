import type {
  Candidate,
  CandidateInput,
  CandidateListResponse,
  CandidatePatch,
  CandidateQuery,
  Note,
  NoteInput,
  NotesListResponse,
} from "@/types/api";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_URL is not configured.");

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (typeof body === "object" && body !== null && "detail" in body) {
        const detail = (body as { detail: unknown }).detail;
        message = typeof detail === "string" ? detail : JSON.stringify(detail);
      }
    } catch {
      // Keep the status-based message when the server did not return JSON.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function queryString(query: CandidateQuery = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const value = params.toString();
  return value ? `?${value}` : "";
}

export const candidateApi = {
  list: (query?: CandidateQuery) =>
    request<CandidateListResponse>(`/records${queryString(query)}`),
  listAll: async (limit = 100) => {
    const records: Candidate[] = [];
    let page = 1;
    let total = Number.POSITIVE_INFINITY;

    while (records.length < total) {
      const result = await candidateApi.list({ page, limit });
      records.push(...result.data);
      total = result.total;
      if (result.data.length === 0) break;
      page = result.page + 1;
    }

    return records;
  },
  get: (id: string) => request<Candidate>(`/records/${encodeURIComponent(id)}`),
  create: (input: CandidateInput) =>
    request<Candidate>("/records", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  replace: (id: string, input: CandidateInput) =>
    request<Candidate>(`/records/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  patch: (id: string, input: CandidatePatch) =>
    request<Candidate>(`/records/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  notes: async (id: string) => {
    const response = await request<NotesListResponse>(
      `/records/${encodeURIComponent(id)}/notes`,
    );
    return response.data;
  },
  addNote: (id: string, input: NoteInput) =>
    request<unknown>(`/records/${encodeURIComponent(id)}/notes`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  deleteNote: (id: string, noteId: string) =>
    request<void>(
      `/records/${encodeURIComponent(id)}/notes/${encodeURIComponent(noteId)}`,
      { method: "DELETE" },
    ),
};

export type { Note };
