import type { AnalysisResponse } from "@/types/api";

/**
 * Upload a CSV file for incident analysis.
 *
 * Uses a relative URL so the request goes through Next.js's built-in proxy
 * (configured in next.config.ts), which forwards it to the Python backend.
 * This avoids CORS issues and works from any host (localhost, Codespaces, etc.).
 *
 * @param file - The CSV file to analyse.
 * @returns The structured analysis result.
 * @throws {Error} If the upload fails or the server returns an error.
 */
export async function uploadIncidentCsv(
  file: File
): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/incidents/analyze", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    let detail = `Server returned ${res.status}`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }

  return res.json() as Promise<AnalysisResponse>;
}

/**
 * Download the last analysis results as a CSV file.
 *
 * Triggers a browser download by creating a temporary anchor element.
 * Returns the filename that was used for the download.
 */
export async function downloadResultsCsv(): Promise<string> {
  const res = await fetch("/api/incidents/results/export");

  if (!res.ok) {
    let detail = `Server returned ${res.status}`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?(.+?)"?$/);
  const filename = match?.[1] ?? "incident-analysis-results.csv";

  // Trigger browser download
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return filename;
}
