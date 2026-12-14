"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { candidateApi } from "@/lib/api";
import type { Candidate, CandidateInput } from "@/types/api";

type Props = { mode: "create" } | { mode: "edit"; id: string };
type FormValues = { full_name: string; email: string; phone: string; position: string; experience_years: string; linkedin_url: string; cv_url: string };
const emptyValues: FormValues = { full_name: "", email: "", phone: "", position: "", experience_years: "", linkedin_url: "", cv_url: "" };

export default function CandidateForm(props: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listQuery = searchParams.toString();
  const candidateId = props.mode === "edit" ? props.id : null;
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [loading, setLoading] = useState(props.mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const savingRef = useRef(false);

  useEffect(() => {
    if (!candidateId) return;
    let active = true;
    candidateApi.get(candidateId).then((record) => {
      if (!active) return;
      setValues({ full_name: record.full_name, email: record.email, phone: record.phone, position: record.position, experience_years: String(record.experience_years), linkedin_url: record.linkedin_url ?? "", cv_url: record.cv_url ?? "" });
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to load candidate for editing.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [candidateId]);

  function change(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    setError(""); setSuccess("");
    const input: CandidateInput = {
      full_name: values.full_name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      position: values.position.trim(),
      experience_years: Number(values.experience_years),
      linkedin_url: values.linkedin_url.trim() || null,
      cv_url: values.cv_url.trim() || null,
    };
    const missingFields = [
      !input.full_name && "Full name",
      !input.email && "Email",
      !input.phone && "Phone",
      !input.position && "Position applied for",
      values.experience_years === "" && "Years of experience",
    ].filter(Boolean);
    if (missingFields.length) {
      setError(`Complete the required fields: ${missingFields.join(", ")}.`);
      return;
    }
    if (!Number.isFinite(input.experience_years) || input.experience_years < 0) {
      setError("Years of experience must be a valid non-negative number.");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      let result: Candidate;
      if (props.mode === "create") result = await candidateApi.create(input);
      else result = await candidateApi.replace(props.id, input);
      setSuccess(props.mode === "create" ? "Candidate registered." : "Candidate details saved.");
      router.push(`/candidates/${result.id}${listQuery ? `?${listQuery}` : ""}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save candidate.");
    } finally { savingRef.current = false; setSaving(false); }
  }

  if (loading) return <main className="p-8" role="status">Loading candidate…</main>;

  const fields: Array<{ key: keyof FormValues; label: string; type?: string; required?: boolean }> = [
    { key: "full_name", label: "Full name", required: true },
    { key: "email", label: "Email", type: "email", required: true },
    { key: "phone", label: "Phone", type: "tel", required: true },
    { key: "position", label: "Position applied for", required: true },
    { key: "experience_years", label: "Years of experience", type: "number", required: true },
    { key: "linkedin_url", label: "LinkedIn URL", type: "url" },
    { key: "cv_url", label: "CV URL", type: "url" },
  ];

  return (
    <main className="min-h-screen bg-[#f6f3ee] px-4 py-8 text-[#24211d] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link href={props.mode === "edit" ? `/candidates/${props.id}${listQuery ? `?${listQuery}` : ""}` : listQuery ? `/?${listQuery}` : "/"} className="font-semibold text-orange-900 hover:underline">← Back</Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-orange-800">Brasaland People & Culture</p>
        <h1 className="my-2 text-3xl font-bold">{props.mode === "create" ? "Register candidate" : "Edit candidate"}</h1>
        <p className="mb-6 text-stone-600">Candidate information for the Brasaland hiring pipeline.</p>
        {error ? <p id="form-error" role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-900">{error}</p> : null}
        {success ? <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-green-900">{success}</p> : null}
        <form noValidate onSubmit={submit} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
          {fields.map(({ key, label, type = "text", required }) => <label key={key} className="block text-sm font-medium">{label}{required ? " *" : ""}<input required={required} aria-invalid={Boolean(error)} aria-describedby={error ? "form-error" : undefined} min={key === "experience_years" ? "0" : undefined} step={key === "experience_years" ? "any" : undefined} type={type} value={values[key]} onChange={(event) => change(key, event.target.value)} className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2" /></label>)}
          <p className="text-xs text-stone-500">* Required fields</p>
          <button disabled={saving} className="rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : props.mode === "create" ? "Register candidate" : "Save changes"}</button>
        </form>
      </div>
    </main>
  );
}
