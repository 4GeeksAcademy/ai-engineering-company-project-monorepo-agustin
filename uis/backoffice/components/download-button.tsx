"use client";

import { useState } from "react";
import { downloadResultsCsv } from "@/lib/api";

interface DownloadButtonProps {
  disabled?: boolean;
}

export default function DownloadButton({
  disabled = false,
}: DownloadButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const filename = await downloadResultsCsv();
      alert(`Downloaded: ${filename}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Download failed";
      alert(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={disabled || loading}
      className="inline-flex items-center gap-2 rounded-md bg-[#15803d] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#166534] disabled:opacity-50"
    >
      {loading ? (
        <span>Exporting…</span>
      ) : (
        <>
          {/* Download icon */}
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          Export CSV
        </>
      )}
    </button>
  );
}
