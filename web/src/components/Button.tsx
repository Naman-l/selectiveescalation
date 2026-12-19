import type { ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "quiet" | "text";
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === "quiet"
      ? "se-btn se-btn--quiet"
      : variant === "text"
        ? "se-btn se-btn--text"
        : "se-btn";

  const combined = className ? `${variantClass} ${className}` : variantClass;
  return <button type={type} className={combined} {...rest} />;
}
