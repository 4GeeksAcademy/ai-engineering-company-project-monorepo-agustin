"use client";

import { useCallback, useState } from "react";
import type { AnalysisState } from "@/types/api";
import { uploadIncidentCsv } from "@/lib/api";
import FileUpload from "@/components/file-upload";
import SummaryCards from "@/components/summary-cards";
import InvalidBreakdown from "@/components/invalid-breakdown";
import CategoryBreakdown from "@/components/category-breakdown";
import StatusBreakdown from "@/components/status-breakdown";
import SatisfactionIndex from "@/components/satisfaction-index";
import DownloadButton from "@/components/download-button";

export default function IncidentsPage() {
  const [state, setState] = useState<AnalysisState>({ status: "idle" });

  const handleFile = useCallback(async (file: File) => {
    setState({ status: "uploading" });
    try {
      const data = await uploadIncidentCsv(file);
      setState({ status: "success", data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unknown error";
      setState({ status: "error", message });
    }
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-8">
      {/* ── Header ──────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-[#24211d]">
          Incident Analyzer
        </h1>
        <p className="mt-1 text-sm text-[#8b7355]">
          Upload a CSV of operational incidents to validate records and
          view the analysis summary.
        </p>
      </div>

      {/* ── File upload ─────────────────────────────────── */}
      <section>
        <FileUpload
          onFileSelected={handleFile}
          disabled={state.status === "uploading"}
        />
      </section>

      {/* ── Loading state ───────────────────────────────── */}
      {state.status === "uploading" && (
        <div className="flex items-center justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e5e0d8] border-t-[#b91c1c]" />
          <span className="ml-3 text-sm text-[#5c4033]">
            Analyzing file…
          </span>
        </div>
      )}

      {/* ── Error state ─────────────────────────────────── */}
      {state.status === "error" && (
        <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-5 py-4">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-medium text-[#b91c1c]">Analysis failed</p>
              <p className="mt-1 text-sm text-[#5c4033]">{state.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Results ─────────────────────────────────────── */}
      {state.status === "success" && (
        <>
          {/* Summary cards */}
          <section>
            <h2 className="mb-3 text-lg font-semibold text-[#24211d]">
              Overview
            </h2>
            <SummaryCards
              total={state.data.total_records}
              valid={state.data.valid_records}
              invalid={state.data.invalid_records}
            />
          </section>

          {/* Two-column layout for breakdowns */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Invalid records */}
            <section className="rounded-lg border border-[#e5e0d8] bg-white px-5 py-4">
              <h2 className="mb-3 text-base font-semibold text-[#24211d]">
                Invalid Records
              </h2>
              <InvalidBreakdown
                breakdown={state.data.invalid_breakdown}
              />
            </section>

            {/* Satisfaction index */}
            <section className="rounded-lg border border-[#e5e0d8] bg-white px-5 py-4">
              <h2 className="mb-3 text-base font-semibold text-[#24211d]">
                Satisfaction Index
              </h2>
              <SatisfactionIndex data={state.data.satisfaction} />
            </section>

            {/* Category breakdown */}
            <section className="rounded-lg border border-[#e5e0d8] bg-white px-5 py-4">
              <h2 className="mb-3 text-base font-semibold text-[#24211d]">
                By Category
              </h2>
              <CategoryBreakdown
                data={state.data.category_breakdown}
              />
            </section>

            {/* Status breakdown */}
            <section className="rounded-lg border border-[#e5e0d8] bg-white px-5 py-4">
              <h2 className="mb-3 text-base font-semibold text-[#24211d]">
                By Status
              </h2>
              <StatusBreakdown data={state.data.status_breakdown} />
            </section>
          </div>

          {/* Export */}
          <section className="flex items-center justify-between rounded-lg border border-[#e5e0d8] bg-white px-5 py-4">
            <div>
              <p className="text-sm font-medium text-[#24211d]">
                Export Results
              </p>
              <p className="text-xs text-[#8b7355]">
                Download the analysis as a CSV file.
              </p>
            </div>
            <DownloadButton />
          </section>
        </>
      )}
    </div>
  );
}
