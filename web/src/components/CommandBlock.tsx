"use client";

import { useState } from "react";

export interface CommandBlockProps {
  command: string;
  leadIn?: string;
  footnote?: string;
}

export function CommandBlock({ command, leadIn, footnote }: CommandBlockProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in non-secure contexts
    }
  }

  return (
    <div className="se-cmd-block">
      {leadIn && <p className="se-cmd-lead">{leadIn}</p>}
      <div className="se-cmd">
        <code>{command}</code>
        <button type="button" className="se-cmd__copy" onClick={handleCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {footnote && <p className="se-cmd-foot">{footnote}</p>}
    </div>
  );
}
