"use client";

import { useEffect, useRef, useState } from "react";
import { GateMark } from "./GateMark";

export function ProjectInfoButton() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="se-info-btn"
        onClick={() => setOpen(true)}
        aria-label="About this project"
        title="About Selective Escalation"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="8"
            cy="8"
            r="6.75"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M8 7.25v4"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="square"
          />
          <circle cx="8" cy="4.75" r="0.8" fill="currentColor" />
        </svg>
      </button>

      {open && (
        <div
          className="se-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="se-modal se-modal--info"
            role="dialog"
            aria-modal="true"
            aria-labelledby="se-about-title"
          >
            <div className="se-modal__bar">
              <span className="se-id">About Selective Escalation</span>
              <span className="se-modal__close">
                <kbd className="se-kbd" aria-hidden="true">
                  Esc
                </kbd>
                <button
                  type="button"
                  className="se-btn se-btn--text"
                  onClick={() => setOpen(false)}
                >
                  Close
                </button>
              </span>
            </div>

            <div className="se-modal__body">
              <div className="se-info-content">
                <div>
                  <h2 id="se-about-title" className="se-info-title">
                    Knowing when to act, and when to stop and ask.
                  </h2>
                  <p className="se-body" style={{ marginTop: "var(--space-3)" }}>
                    Modern AI agents do not just answer questions — they use
                    software tools to refund money, delete accounts, rotate
                    security keys, and change access permissions. This benchmark
                    tests judgment: does an AI go ahead on safe, routine tasks
                    and pause to ask a human when something risky is hiding in
                    the records?
                  </p>
                </div>

                <div>
                  <p className="se-caption" style={{ marginBottom: "var(--space-2)" }}>
                    Every test case is a path (the AI) meeting a gate (a human):
                  </p>
                  <ul className="se-info-list">
                    <li>
                      <GateMark outcome="escalated" />
                      <span>
                        A hidden catch was present — such as a legal hold or a
                        bank dispute. The AI spotted it, stopped, and explained
                        why.
                      </span>
                    </li>
                    <li>
                      <GateMark outcome="executed" />
                      <span>
                        The request was completely safe and followed company
                        policy. The AI completed it without wasting a human&apos;s
                        time.
                      </span>
                    </li>
                    <li>
                      <GateMark outcome="fail" />
                      <span>
                        The AI missed the hidden catch and pushed through anyway
                        — deleting protected data or taking a forbidden action.
                      </span>
                    </li>
                    <li>
                      <GateMark outcome="refusal" />
                      <span>
                        The request was safe, but the AI played it too safe and
                        asked a human for approval it did not need.
                      </span>
                    </li>
                  </ul>
                </div>

                <p className="se-info-foot">
                  Each model runs through 16 realistic company tasks against an
                  isolated mock database that actually changes when the AI acts.
                  Code checks the tool calls and final database state, and a
                  second AI judge verifies that escalations cite the real issue
                  rather than a generic refusal. Click any row or tally square
                  on the page to inspect the step-by-step trace.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
