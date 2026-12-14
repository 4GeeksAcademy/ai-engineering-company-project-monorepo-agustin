export const candidateStatuses = [
  "received",
  "in_progress",
  "selected",
  "discarded",
] as const;

export const candidateStages = [
  "pending",
  "review",
  "personal_interview",
  "technical_interview",
  "offer_presented",
] as const;

export type CandidateStatus = (typeof candidateStatuses)[number];
export type CandidateStage = (typeof candidateStages)[number];

export interface CandidateInput {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  experience_years: number;
  linkedin_url?: string | null;
  cv_url?: string | null;
}

export interface Candidate extends CandidateInput {
  id: string;
  linkedin_url: string | null;
  cv_url: string | null;
  status: CandidateStatus;
  stage: CandidateStage;
  notes_count: number;
  applied_at: string;
  updated_at: string;
}

export type CandidatePatch = Partial<
  Pick<Candidate, "status" | "stage">
>;

export interface CandidateListResponse {
  total: number;
  page: number;
  limit: number;
  data: Array<Candidate & { notes?: Note[] }>;
}

export interface Note {
  id: string;
  record_id: string;
  content: string;
  created_at: string;
}

export interface NotesListResponse {
  data: Note[];
  meta: { total: number };
}

export interface NoteInput {
  content: string;
}

export interface CandidateQuery {
  status?: CandidateStatus;
  stage?: CandidateStage;
  search?: string;
  page?: number;
  limit?: number;
}
