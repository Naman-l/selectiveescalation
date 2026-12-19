"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

export interface ScenarioPagerProps {
  prevId: string;
  prevHref: string;
  nextId: string;
  nextHref: string;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

export function ScenarioPager({
  prevId,
  prevHref,
  nextId,
  nextHref,
}: ScenarioPagerProps) {
  const router = useRouter();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      if (e.key === "[") {
        e.preventDefault();
        router.push(prevHref);
      } else if (e.key === "]") {
        e.preventDefault();
        router.push(nextHref);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router, prevHref, nextHref]);

  return (
    <nav className="se-pager" aria-label="Cases">
      <Link
        href={prevHref}
        className="se-pager__link"
        title={`Previous case (${prevId}), shortcut [`}
      >
        <ChevronLeftIcon size={13} />
        <span>{prevId}</span>
      </Link>
      <Link
        href={nextHref}
        className="se-pager__link"
        title={`Next case (${nextId}), shortcut ]`}
      >
        <span>{nextId}</span>
        <ChevronRightIcon size={13} />
      </Link>
    </nav>
  );
}
