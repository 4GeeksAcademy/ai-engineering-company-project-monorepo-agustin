"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import CandidateDetail from "@/components/candidate-detail";

export default function CandidatePage() {
  return <Suspense fallback={<main className="p-8">Loading candidate…</main>}><CandidatePageContent /></Suspense>;
}

function CandidatePageContent() {
  const { id } = useParams<{ id: string }>();
  return <CandidateDetail id={id} />;
}
