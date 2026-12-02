import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { WritingEditDialog } from "../components/WritingEditDialog";
import { getWritingSample, writingKeys } from "../features/writing/api";

export function WritingDetailPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const librarySearch = typeof location.state?.librarySearch === "string"
    ? location.state.librarySearch : "";
  const [editing, setEditing] = useState(false);
  const query = useQuery({
    queryKey: [...writingKeys.samples, id],
    queryFn: () => getWritingSample(id),
    enabled: Boolean(id),
  });
  const sample = query.data?.data;

  return (
    <section className="mx-auto max-w-4xl">
      <Link className="text-sm text-indigo-700 hover:underline" to={`/writing${librarySearch ? `?${librarySearch}` : ""}`}>
        ← Writing Library
      </Link>
      {query.isPending && <p className="mt-6" role="status">Loading writing…</p>}
      {query.isError && <p className="mt-6 text-red-700" role="alert">{query.error.message}</p>}
      {sample && (
        <>
          {editing && <WritingEditDialog key={sample.updatedAt} sample={sample} onClose={() => setEditing(false)} />}
          <div className="mt-6 flex items-start justify-between gap-4">
            <h1 className="text-3xl font-semibold">{sample.title}</h1>
            <button className="rounded border px-4 py-2 text-sm text-indigo-700" type="button" onClick={() => setEditing(true)}>Edit</button>
          </div>
          <p className="mt-3 text-xs uppercase text-slate-500">
            {sample.documentType.replaceAll("_", " ")} · {sample.origin} · {sample.status}
          </p>
          {sample.description && <p className="mt-4 text-sm text-slate-600">{sample.description}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {(sample.tags ?? []).map(tag => <span key={tag.id} className="rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-700">{tag.name}</span>)}
          </div>
          <article aria-label="Full writing" className="mt-6 whitespace-pre-wrap break-words rounded-lg border bg-white p-6 leading-8 text-slate-800">
            {sample.content}
          </article>
          {Boolean(sample.sourceSampleIds?.length) && (
            <div className="mt-6">
              <h2 className="font-semibold">Source writing</h2>
              <ul className="mt-2 list-inside list-disc text-sm text-indigo-700">
                {sample.sourceSampleIds?.map((sourceId, index) => <li key={sourceId}><Link className="hover:underline" to={`/writing/${sourceId}`}>Source sample {index + 1}</Link></li>)}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
