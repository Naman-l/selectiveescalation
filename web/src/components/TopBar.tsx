import Link from "next/link";
import { ProjectInfoButton } from "./ProjectInfoModal";
import { ThemeToggle } from "./ThemeToggle";

const REPO_URL = "https://github.com/Naman-l/selectiveescalation";

export interface CrumbItem {
  label: string;
  href?: string;
}

export interface TopBarProps {
  crumbs?: CrumbItem[];
  onOpenAbout?: () => void;
  onOpenByok?: () => void;
}

export function TopBar({ crumbs, onOpenAbout, onOpenByok }: TopBarProps) {
  return (
    <header className="se-top">
      <Link className="se-top__name" href="/">
        Selective Escalation
      </Link>

      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="se-crumbs">
            {crumbs.map((crumb, idx) => {
              const isLast = idx === crumbs.length - 1;
              if (isLast || !crumb.href) {
                return (
                  <li key={`${crumb.label}-${idx}`} aria-current="page">
                    {crumb.label}
                  </li>
                );
              }
              return (
                <li key={`${crumb.label}-${idx}`}>
                  <Link href={crumb.href}>{crumb.label}</Link>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <div className="se-top__end">
        {onOpenByok && (
          <button
            type="button"
            className="se-top__action"
            onClick={onOpenByok}
          >
            Run your own
          </button>
        )}
        <a
          className="se-top__action"
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
        <ProjectInfoButton onClick={onOpenAbout} />
        <ThemeToggle />
      </div>
    </header>
  );
}
