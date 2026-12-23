"use client";

import { useState } from "react";

export default function CopyButton({
  text,
  label = "Copy message",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-lg border border-forest px-3 py-1.5 text-sm font-semibold text-forest hover:bg-mint"
    >
      {copied ? "Copied" : label}
    </button>
  );
}