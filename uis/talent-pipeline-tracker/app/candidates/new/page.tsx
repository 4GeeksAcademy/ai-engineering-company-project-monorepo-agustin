import { Suspense } from "react";
import CandidateForm from "@/components/candidate-form";

export default function NewCandidatePage() {
  return <Suspense fallback={<main className="p-8">Loading…</main>}><CandidateForm mode="create" /></Suspense>;
}
