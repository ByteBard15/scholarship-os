import { WritingEditDialog } from "../components/WritingEditDialog";
import { RequestButton } from "../components/RequestButton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  createWritingSample,
  deleteWritingSample,
  listWritingSamples,
  listWritingTags,
  writingKeys,
} from "../features/writing/api";
import type {
  WritingSample,
  WritingDocumentType,
} from "../features/writing/types";

const documentTypes: Array<{ value: WritingDocumentType; label: string }> = [
  { value: "personal_statement", label: "Personal statement" },
  { value: "motivation_letter", label: "Motivation letter" },
  { value: "statement_of_purpose", label: "Statement of purpose" },
  { value: "recommendation_letter", label: "Recommendation letter" },
  { value: "essay", label: "Essay" },
  { value: "cover_letter", label: "Cover letter" },
  { value: "email", label: "Email" },
  { value: "other", label: "Other" },
];

export function WritingLibraryPage() {
  const client = useQueryClient();
  const [editing, setEditing] = useState<WritingSample | null>(null);
  const [params, setParams] = useSearchParams();
  const rawPage = Number(params.get("page") ?? 1);
  const page =
    Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 1000000
      ? rawPage
      : 1;
  const rawSize = Number(params.get("pageSize") ?? 20);
  const pageSize = [10, 20, 50, 100].includes(rawSize) ? rawSize : 20;
  const setPage = (next: number) =>
    setParams((previous) => {
      const updated = new URLSearchParams(previous);
      updated.set("page", String(next));
      return updated;
    });
  const samples = useQuery({
    queryKey: [...writingKeys.samples, page, pageSize],
    queryFn: () => listWritingSamples(page, pageSize),
  });
  useEffect(() => {
    if (samples.data && page > Math.max(1, samples.data.meta.totalPages)) {
      setParams(
        (previous) => {
          const updated = new URLSearchParams(previous);
          updated.set(
            "page",
            String(Math.max(1, samples.data.meta.totalPages)),
          );
          return updated;
        },
        { replace: true },
      );
    }
  }, [samples.data, page, setParams]);
  const tags = useQuery({
    queryKey: writingKeys.tags,
    queryFn: listWritingTags,
  });
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] =
    useState<WritingDocumentType>("personal_statement");
  const [description, setDescription] = useState("");
  const [tagText, setTagText] = useState("");
  const [content, setContent] = useState("");
  const create = useMutation({
    mutationFn: createWritingSample,
    onSuccess: () => {
      setPage(1);
      setTitle("");
      setDescription("");
      setTagText("");
      setContent("");
      void client.invalidateQueries({ queryKey: writingKeys.all });
    },
  });
  const remove = useMutation({
    mutationFn: deleteWritingSample,
    onSuccess: () =>
      void client.invalidateQueries({ queryKey: writingKeys.all }),
  });
  const availableTagNames = (tags.data?.data ?? [])
    .map((tag) => tag.name)
    .join(", ");

  return (
    <section>
      {editing && (
        <WritingEditDialog
          key={editing.id}
          sample={editing}
          onClose={() => setEditing(null)}
        />
      )}
      <h1 className="text-3xl font-semibold">Writing Library</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">
        Add factual source writing for application agents to find by tag. Agent
        drafts remain suggestions and preserve links to the source samples they
        used.
      </p>

      <form
        className="mt-6 grid gap-3 rounded-lg border bg-white p-5 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate({
            title,
            documentType,
            content,
            description: description || undefined,
            tagNames: tagText
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
          });
        }}
      >
        <h2 className="font-semibold md:col-span-2">Add source writing</h2>
        <label className="grid gap-1 text-sm">
          Title
          <input
            className="rounded border px-3 py-2"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Document type
          <select
            className="rounded border px-3 py-2"
            value={documentType}
            onChange={(event) =>
              setDocumentType(event.target.value as WritingDocumentType)
            }
          >
            {documentTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          Description
          <input
            className="rounded border px-3 py-2"
            placeholder="What this writing is useful for"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          Tags
          <input
            className="rounded border px-3 py-2"
            placeholder="biomedical engineering, leadership, healthcare access"
            value={tagText}
            onChange={(event) => setTagText(event.target.value)}
          />
          <span className="text-xs text-slate-500">
            Separate tags with commas. Existing tags:{" "}
            {availableTagNames || "none"}.
          </span>
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          Writing
          <textarea
            className="min-h-64 rounded border px-3 py-2"
            required
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
        <RequestButton
          pending={create.isPending}
          className="rounded bg-indigo-700 px-4 py-2 text-white md:col-span-2 disabled:opacity-50"
          disabled={create.isPending}
          type="submit"
        >
          {create.isPending ? "Saving…" : "Save writing sample"}
        </RequestButton>
        {create.isError && (
          <p className="text-sm text-red-700 md:col-span-2">
            {create.error.message}
          </p>
        )}
      </form>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Available samples</h2>
        <span className="text-sm text-slate-500">
          {samples.data?.meta.total ?? 0} samples
        </span>
      </div>
      {samples.isPending && <p className="mt-4">Loading writing samples…</p>}
      {samples.isError && (
        <p className="mt-4 text-red-700">{samples.error.message}</p>
      )}
      <div className="mt-4 grid gap-4">
        {(samples.data?.data ?? []).map((sample) => (
          <article className="relative rounded-lg border bg-white p-5 hover:border-indigo-400" key={sample.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-medium">
                  <Link className="text-indigo-700 hover:underline after:absolute after:inset-0" to={`/writing/${sample.id}`} state={{ librarySearch: params.toString() }}>
                    {sample.title}
                  </Link>
                </h3>
                <p className="mt-1 text-xs uppercase text-slate-500">
                  {sample.documentType.replaceAll("_", " ")} · {sample.origin} ·{" "}
                  {sample.status}
                </p>
              </div>
              <div className="relative z-10 flex items-center gap-4">
                <button
                  type="button"
                  className="text-sm font-medium text-indigo-700"
                  onClick={() => setEditing(sample)}
                >
                  Edit
                </button>
                <RequestButton
                  pending={remove.isPending}
                  className="text-sm text-red-700"
                  disabled={remove.isPending}
                  onClick={() => remove.mutateAsync(sample.id)}
                  type="button"
                >
                  Delete
                </RequestButton>
              </div>
            </div>
            {sample.description && (
              <p className="mt-3 text-sm text-slate-600">
                {sample.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {(sample.tags ?? []).map((tag) => (
                <span
                  className="rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-700"
                  key={tag.id}
                >
                  {tag.name}
                </span>
              ))}
            </div>
            <span aria-hidden="true" className="mt-4 inline-block text-sm font-medium text-indigo-700">
              Read full writing →
            </span>
            {sample.sourceSampleIds?.length ? (
              <p className="mt-3 text-xs text-slate-500">
                Derived from {sample.sourceSampleIds.length} source sample(s)
              </p>
            ) : null}
          </article>
        ))}
      </div>
      {samples.data && samples.data.meta.total === 0 && (
        <p className="mt-4 text-sm text-slate-600">No writing samples yet.</p>
      )}
      <nav
        aria-label="Writing sample pagination"
        className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <label className="flex items-center gap-2">
          Samples per page
          <select
            className="rounded border px-2 py-1"
            value={pageSize}
            onChange={(event) =>
              setParams((previous) => {
                const updated = new URLSearchParams(previous);
                updated.set("pageSize", event.target.value);
                updated.set("page", "1");
                return updated;
              })
            }
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <span>
          {samples.data
            ? `${samples.data.meta.total} sample(s) · Page ${page} of ${Math.max(1, samples.data.meta.totalPages)}`
            : "Loading…"}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded border px-3 py-2 disabled:opacity-50"
            disabled={page === 1 || samples.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded border px-3 py-2 disabled:opacity-50"
            disabled={
              !samples.data ||
              page >= samples.data.meta.totalPages ||
              samples.isFetching
            }
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </nav>
    </section>
  );
}
