import Link from "next/link";
import { ProjectInfoButton } from "./ProjectInfoModal";
import { ThemeToggle } from "./ThemeToggle";

export interface CrumbItem {
  label: string;
  href?: string;
}

export interface TopBarProps {
  crumbs?: CrumbItem[];
}

export function TopBar({ crumbs }: TopBarProps) {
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
        <ProjectInfoButton />
        <ThemeToggle />
      </div>
    </header>
  );
}
