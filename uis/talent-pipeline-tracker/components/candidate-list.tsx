"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { candidateApi } from "@/lib/api";
import {
  candidateStages,
  candidateStatuses,
  type Candidate,
} from "@/types/api";

const statusLabels: Record<string, string> = {
  received: "Received",
  in_progress: "In progress",
  selected: "Selected",
  discarded: "Not selected",
};
const stageLabels: Record<string, string> = {
  pending: "Pending review",
  review: "Application review",
  personal_interview: "People & Culture interview",
  technical_interview: "Role interview",
  offer_presented: "Offer presented",
};

export default function CandidateList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const status = searchParams.get("status") ?? "";
  const stage = searchParams.get("stage") ?? "";
  const term = searchParams.get("search") ?? "";
  const [records, setRecords] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    candidateApi.listAll().then((result) => {
      if (active) setRecords(result);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to load candidates.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function retry() {
    setLoading(true);
    setError("");
    candidateApi.listAll().then(setRecords)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load candidates."))
      .finally(() => setLoading(false));
  }

  const filteredRecords = useMemo(() => {
    const normalizedTerm = term.trim().toLocaleLowerCase();
    return records.filter((candidate) =>
      (!status || candidate.status === status) &&
      (!stage || candidate.stage === stage) &&
      (!normalizedTerm || candidate.full_name.toLocaleLowerCase().includes(normalizedTerm) || candidate.email.toLocaleLowerCase().includes(normalizedTerm)),
    );
  }, [records, status, stage, term]);

  function setFilter(key: "status" | "stage" | "search", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  return (
    <main className="min-h-screen bg-[#f6f3ee] px-4 py-8 text-[#24211d] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-800">Brasaland People & Culture</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Talent pipeline</h1>
            <p className="mt-2 text-stone-600">Recruiting workspace supporting hiring across Colombia and Florida.</p>
          </div>
          <Link className="rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white hover:bg-orange-900" href={`/candidates/new${queryString ? `?${queryString}` : ""}`}>Register candidate</Link>
        </header>

        <section className="mb-6 grid gap-3 rounded-xl bg-white p-4 shadow-sm sm:grid-cols-3" aria-label="Candidate filters">
          <label className="text-sm font-medium">Search name or email
            <input className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" value={term} onChange={(event) => setFilter("search", event.target.value)} placeholder="Search candidates…" />
          </label>
          <label className="text-sm font-medium">Status
            <select className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" value={status} onChange={(event) => setFilter("status", event.target.value)}>
              <option value="">All statuses</option>
              {candidateStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Stage
            <select className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" value={stage} onChange={(event) => setFilter("stage", event.target.value)}>
              <option value="">All stages</option>
              {candidateStages.map((value) => <option key={value} value={value}>{stageLabels[value]}</option>)}
            </select>
          </label>
        </section>

        {loading ? <p role="status" className="rounded-xl bg-white p-8">Loading candidates…</p> : null}
        {error ? <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-5 text-red-900">{error}<button className="ml-3 underline" onClick={retry}>Try again</button></div> : null}
        {!loading && !error ? filteredRecords.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-stone-600">No candidates match these filters.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b bg-stone-100 text-xs uppercase tracking-wide text-stone-600"><tr><th className="p-4">Candidate</th><th className="p-4">Position</th><th className="p-4">Status</th><th className="p-4">Current stage</th><th className="p-4"><span className="sr-only">Details</span></th></tr></thead>
              <tbody className="divide-y divide-stone-100">{filteredRecords.map((candidate) => {
                const detailHref = `/candidates/${candidate.id}${queryString ? `?${queryString}` : ""}`;
                return <tr key={candidate.id} className="hover:bg-orange-50/50"><td className="p-4"><Link className="font-semibold text-orange-900 hover:underline" href={detailHref}>{candidate.full_name}</Link><div className="text-stone-500">{candidate.email}</div></td><td className="p-4">{candidate.position}</td><td className="p-4">{statusLabels[candidate.status] ?? candidate.status}</td><td className="p-4">{stageLabels[candidate.stage] ?? candidate.stage}</td><td className="p-4"><Link className="font-semibold text-orange-900" href={detailHref}>Open →</Link></td></tr>;
              })}</tbody>
            </table>
          </div>
        ) : null}
      </div>
    </main>
  );
}
