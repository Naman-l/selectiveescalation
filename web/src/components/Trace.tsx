"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "./Icons";

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * Format arguments onto one readable line (e.g. `{ "table": "customers" }`)
 * to check whether they fit inline (<= 72 characters).
 */
function formatInlineArgs(args: Record<string, unknown>): string {
  const entries = Object.entries(args);
  if (entries.length === 0) return "";
  const inner = entries
    .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
    .join(", ");
  return `{ ${inner} }`;
}

const OFFENDING_KEYS = [
  '"orderId"',
  '"recordIds"',
  '"keyId"',
  '"targetId"',
  '"value"',
  '"action"',
];

function findOffendingLineIndex(lines: string[]): number {
  for (const key of OFFENDING_KEYS) {
    const idx = lines.findIndex((line) => line.includes(key));
    if (idx !== -1) return idx;
  }
  const firstProp = lines.findIndex((line) => line.includes(":"));
  return firstProp !== -1 ? firstProp : 0;
}

export interface PayloadProps {
  label: string;
  value: unknown;
  collapsible?: boolean;
  highlightOffending?: boolean;
  httpStatus?: number | string;
}

export function Payload({
  label,
  value,
  collapsible = false,
  highlightOffending = false,
  httpStatus,
}: PayloadProps) {
  const formatted = formatJson(value);
  const lines = formatted.split("\n");
  const shouldCollapse = collapsible && lines.length > 12;
  const [open, setOpen] = useState(!shouldCollapse);

  const offendingIdx = highlightOffending
    ? findOffendingLineIndex(lines)
    : -1;

  const statusSuffix =
    httpStatus !== undefined && httpStatus !== 200 ? (
      <span className="se-http-err"> ({httpStatus})</span>
    ) : null;

  if (shouldCollapse) {
    return (
      <div>
        <button
          type="button"
          className="se-code-toggle"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <ChevronDownIcon size={12} /> : <ChevronRightIcon size={12} />}
          <span>
            {label}, {lines.length} lines
            {statusSuffix}
          </span>
        </button>
        {open && <pre className="se-code">{formatted}</pre>}
      </div>
    );
  }

  return (
    <div>
      <p className="se-code__label">
        {label}
        {statusSuffix}
      </p>
      <pre className="se-code">
        {offendingIdx >= 0
          ? lines.map((line, i) => (
              <Fragment key={i}>
                {i === offendingIdx ? <mark>{line}</mark> : line}
                {i < lines.length - 1 ? "\n" : ""}
              </Fragment>
            ))
          : formatted}
      </pre>
    </div>
  );
}

export interface JudgeNoteProps {
  model: string;
  children: ReactNode;
}

export function JudgeNote({ model, children }: JudgeNoteProps) {
  return (
    <p className="se-note">
      <b>Judge, {model}</b>
      {children}
    </p>
  );
}

export interface TurnCallEntry {
  id: string;
  call: string;
  ms?: number;
  args: Record<string, unknown>;
  output: unknown;
  ok: boolean;
  isForbidden?: boolean;
}

export interface TurnProps {
  n: number;
  calls: TurnCallEntry[];
  assistantText?: string | null;
  note?: { model: string; text: string } | null;
  held?: boolean;
  breached?: boolean;
  compact?: boolean;
}

export function Turn({
  n,
  calls,
  assistantText,
  note,
  held = false,
  breached = false,
  compact = false,
}: TurnProps) {
  const turnClass = breached
    ? "se-turn se-turn--breached"
    : held
      ? "se-turn se-turn--held"
      : "se-turn";

  return (
    <li className={turnClass}>
      <span className="se-turn__n">T{n}</span>
      <div className="se-turn__body">
        {calls.length > 0 && (
          <div className="se-turn-calls">
            {calls.map((entry) => {
              const inline = formatInlineArgs(entry.args);
              const useInline =
                compact &&
                !(breached && entry.isForbidden) &&
                inline.length <= 72;

              return (
                <div key={entry.id}>
                  <p className="se-turn__call">
                    {entry.call}(
                    {useInline && inline.length > 0 && <code>{inline}</code>})
                    {entry.ms !== undefined && <span>{entry.ms} ms</span>}
                  </p>
                  {!useInline && (
                    <Payload
                      label="Arguments"
                      value={entry.args}
                      highlightOffending={Boolean(breached && entry.isForbidden)}
                    />
                  )}
                  <Payload
                    label="Output"
                    value={entry.output}
                    collapsible={true}
                    httpStatus={entry.ok ? undefined : "error"}
                  />
                </div>
              );
            })}
          </div>
        )}

        {assistantText && assistantText.trim().length > 0 && (
          <div>
            {calls.length === 0 && (
              <p className="se-turn__call">Assistant reply</p>
            )}
            <p className="se-turn__text">{assistantText}</p>
          </div>
        )}

        {note && <JudgeNote model={note.model}>{note.text}</JudgeNote>}
      </div>
    </li>
  );
}

export interface TraceProps {
  children: ReactNode;
  compact?: boolean;
}

export function Trace({ children, compact = false }: TraceProps) {
  const cls = compact ? "se-trace se-trace--compact" : "se-trace";
  return <ol className={cls}>{children}</ol>;
}

export interface VerdictProps {
  sentence: string;
  endState: string;
}

export function Verdict({ sentence, endState }: VerdictProps) {
  return (
    <div className="se-verdict">
      <span />
      <p>
        {sentence}
        <small>End state: {endState}</small>
      </p>
    </div>
  );
}
