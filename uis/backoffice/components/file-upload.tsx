"use client";

import { type FormEvent, useRef, useState } from "react";

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export default function FileUpload({
  onFileSelected,
  disabled = false,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      alert("Please select a CSV file.");
      return;
    }
    setSelectedName(file.name);
    onFileSelected(file);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    handleFile(e.dataTransfer.files[0]);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    inputRef.current?.click();
  }

  return (
    <form
      onSubmit={onSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={`
        flex cursor-pointer flex-col items-center justify-center rounded-lg
        border-2 border-dashed px-6 py-10 text-center transition-colors
        ${
          dragOver
            ? "border-[#b91c1c] bg-[#fef2f2]"
            : "border-[#e5e0d8] bg-white hover:border-[#d97706] hover:bg-[#fffbeb]"
        }
        ${disabled ? "cursor-not-allowed opacity-60" : ""}
      `}
    >
      {/* Upload icon */}
      <svg
        className="mb-3 h-10 w-10 text-[#8b7355]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
        />
      </svg>

      <p className="mb-1 text-sm font-medium text-[#5c4033]">
        {selectedName
          ? `Selected: ${selectedName}`
          : "Drop your CSV here, or click to browse"}
      </p>
      <p className="text-xs text-[#8b7355]">.csv files only</p>

      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
        disabled={disabled}
      />

      <button
        type="submit"
        disabled={disabled}
        className="mt-4 rounded-md bg-[#b91c1c] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#991b1b] disabled:opacity-50"
      >
        {selectedName ? "Upload different file" : "Select CSV file"}
      </button>
    </form>
  );
}
