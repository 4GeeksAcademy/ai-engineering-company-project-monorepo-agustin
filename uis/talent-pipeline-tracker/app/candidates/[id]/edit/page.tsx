"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import CandidateForm from "@/components/candidate-form";

export default function EditCandidatePage() {
  return <Suspense fallback={<main className="p-8">Loading candidate…</main>}><EditCandidateContent /></Suspense>;
}

function EditCandidateContent() {
  const { id } = useParams<{ id: string }>();
  return <CandidateForm mode="edit" id={id} />;
}
