import { Suspense } from "react";
import CandidateList from "@/components/candidate-list";

export default function Home() {
  return (
    <Suspense fallback={<main className="p-8">Loading Brasaland candidate pipeline…</main>}>
      <CandidateList />
    </Suspense>
  );
}
