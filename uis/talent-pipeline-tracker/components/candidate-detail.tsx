"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { candidateApi } from "@/lib/api";
import { candidateStages, candidateStatuses, type Candidate, type Note } from "@/types/api";

const statusLabels: Record<string, string> = { received: "Received", in_progress: "In progress", selected: "Selected", discarded: "Not selected" };
const stageLabels: Record<string, string> = { pending: "Pending review", review: "Application review", personal_interview: "People & Culture interview", technical_interview: "Role interview", offer_presented: "Offer presented" };

export default function CandidateDetail({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const listQuery = searchParams.toString();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(true);
  const [candidateError, setCandidateError] = useState("");
  const [notesError, setNotesError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [noteText, setNoteText] = useState("");

  const loadCandidate = useCallback(() => {
    setCandidateLoading(true);
    setCandidateError("");
    candidateApi.get(id).then(setCandidate).catch((cause: unknown) => {
      setCandidateError(cause instanceof Error ? cause.message : "Unable to load candidate details.");
    }).finally(() => setCandidateLoading(false));
  }, [id]);
  const loadNotes = useCallback(() => {
    setNotesLoading(true);
    setNotesError("");
    candidateApi.notes(id).then(setNotes).catch((cause: unknown) => {
      setNotesError(cause instanceof Error ? cause.message : "Unable to load candidate notes.");
    }).finally(() => setNotesLoading(false));
  }, [id]);
  useEffect(() => {
    let active = true;
    candidateApi.get(id).then((record) => { if (active) setCandidate(record); }).catch((cause: unknown) => {
      if (active) setCandidateError(cause instanceof Error ? cause.message : "Unable to load candidate details.");
    }).finally(() => { if (active) setCandidateLoading(false); });
    candidateApi.notes(id).then((recordNotes) => { if (active) setNotes(recordNotes); }).catch((cause: unknown) => {
      if (active) setNotesError(cause instanceof Error ? cause.message : "Unable to load candidate notes.");
    }).finally(() => { if (active) setNotesLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function runMutation(action: () => Promise<void>, successMessage: string, fallbackMessage: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFeedback("");
    try {
      await action();
      setFeedback(successMessage);
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : fallbackMessage);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function update(change: { status?: Candidate["status"]; stage?: Candidate["stage"] }) {
    if (!candidate) return;
    await runMutation(async () => { setCandidate(await candidateApi.patch(id, change)); }, "Candidate progress updated.", "Update failed.");
  }

  async function addNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteText.trim()) return;
    await runMutation(async () => {
      await candidateApi.addNote(id, { content: noteText.trim() });
      setNoteText("");
      setNotes(await candidateApi.notes(id));
      setCandidate(await candidateApi.get(id));
    }, "Internal note added.", "Could not add note.");
  }

  async function deleteNote(noteId: string) {
    await runMutation(async () => {
      await candidateApi.deleteNote(id, noteId);
      setNotes(await candidateApi.notes(id));
      setCandidate(await candidateApi.get(id));
    }, "Internal note deleted.", "Could not delete note.");
  }

  if (candidateLoading) return <main className="p-8" role="status">Loading candidate details…</main>;
  if (candidateError || !candidate) return <main className="mx-auto max-w-3xl p-8"><p role="alert" className="rounded bg-red-50 p-4 text-red-900">{candidateError || "Candidate not found."}</p><button className="mt-4 underline" onClick={loadCandidate}>Try again</button></main>;

  return (
    <main className="min-h-screen bg-[#f6f3ee] px-4 py-8 text-[#24211d] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href={listQuery ? `/?${listQuery}` : "/"} className="font-semibold text-orange-900 hover:underline">← Back to pipeline</Link>
        <header className="my-6 flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-widest text-orange-800">Brasaland People & Culture</p><h1 className="mt-2 text-3xl font-bold">{candidate.full_name}</h1><p className="mt-1 text-stone-600">{candidate.position}</p></div><Link href={`/candidates/${id}/edit${listQuery ? `?${listQuery}` : ""}`} className="rounded-lg border border-orange-800 px-4 py-2 font-semibold text-orange-900 hover:bg-orange-50">Edit candidate</Link></header>
        {feedback ? <p role={feedback === "Candidate progress updated." || feedback === "Internal note added." || feedback === "Internal note deleted." ? "status" : "alert"} className={`mb-4 rounded-lg p-3 ${feedback === "Candidate progress updated." || feedback === "Internal note added." || feedback === "Internal note deleted." ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}>{feedback}</p> : null}
        <section className="grid gap-5 rounded-xl bg-white p-6 shadow-sm sm:grid-cols-2">
          <Field label="Email" value={candidate.email} /><Field label="Phone" value={candidate.phone} /><Field label="Position" value={candidate.position} /><Field label="Years of experience" value={String(candidate.experience_years)} /><Field label="Application date" value={new Date(candidate.applied_at).toLocaleDateString()} /><Field label="Last updated" value={new Date(candidate.updated_at).toLocaleDateString()} /><Field label="LinkedIn" value={candidate.linkedin_url} link /><Field label="CV" value={candidate.cv_url} link />
          <label className="text-sm font-medium">Status<select disabled={busy} className="mt-1 block w-full rounded border border-stone-300 p-2" value={candidate.status} onChange={(event) => void update({ status: event.target.value as Candidate["status"] })}>{candidateStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></label>
          <label className="text-sm font-medium">Stage<select disabled={busy} className="mt-1 block w-full rounded border border-stone-300 p-2" value={candidate.stage} onChange={(event) => void update({ stage: event.target.value as Candidate["stage"] })}>{candidateStages.map((value) => <option key={value} value={value}>{stageLabels[value]}</option>)}</select></label>
        </section>
        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">Internal notes <span className="text-sm font-normal text-stone-500">({candidate.notes_count})</span></h2>
          {notesLoading ? <p role="status" className="my-4 text-stone-600">Loading notes…</p> : notesError ? <div className="my-4"><p role="alert" className="text-red-800">{notesError}</p><button className="mt-2 underline" onClick={loadNotes}>Retry loading notes</button></div> : notes.length ? <ul className="my-4 space-y-3">{notes.map((note) => <li key={note.id} className="flex items-start justify-between gap-3 rounded-lg bg-stone-50 p-4"><div><p className="whitespace-pre-wrap">{note.content}</p><time className="mt-2 block text-xs text-stone-500">{new Date(note.created_at).toLocaleString()}</time></div><button disabled={busy} className="text-sm font-semibold text-red-800 underline disabled:opacity-50" onClick={() => void deleteNote(note.id)}>Delete</button></li>)}</ul> : <p className="my-4 text-stone-600">No internal notes yet.</p>}
          <form onSubmit={addNote} className="flex flex-col gap-3 sm:flex-row"><label className="sr-only" htmlFor="note-content">New internal note</label><textarea id="note-content" required minLength={1} maxLength={2000} className="min-h-20 flex-1 rounded-lg border border-stone-300 p-3" value={noteText} onChange={(event) => setNoteText(event.target.value)} placeholder="Add an internal note…" /><button disabled={busy || !noteText.trim()} className="rounded-lg bg-orange-800 px-5 py-3 font-semibold text-white disabled:opacity-50">Add note</button></form>
        </section>
      </div>
    </main>
  );
}

function Field({ label, value, link = false }: { label: string; value: string | null; link?: boolean }) {
  return <div><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>{value ? link ? <a className="break-all text-orange-900 underline" href={value} target="_blank" rel="noreferrer">Open link</a> : <p className="mt-1">{value}</p> : <p className="mt-1 text-stone-400">Not provided</p>}</div>;
}
