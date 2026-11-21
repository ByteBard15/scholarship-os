import { useState } from "react";

export function CopyReferenceButton({
  id,
  className = "rounded border px-2 py-1 text-xs text-slate-600",
}: {
  id: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(id);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      className={className}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void copy();
      }}
      aria-label={`Copy reference ${id}`}
      title={id}
    >
      {copied ? "Copied" : "Copy reference"}
    </button>
  );
}
