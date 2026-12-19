import type { ReactNode } from "react";

export interface NoticeProps {
  children: ReactNode;
  severity?: "fail";
}

export function Notice({ children, severity }: NoticeProps) {
  const cls =
    severity === "fail" ? "se-notice se-notice--fail" : "se-notice";
  return (
    <p className={cls}>
      <span>{children}</span>
    </p>
  );
}
