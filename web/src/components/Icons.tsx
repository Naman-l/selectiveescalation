import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "viewBox"> & {
  size?: number;
};

/**
 * Single geometric 1.5px-stroke inline SVG icon set shared across the UI,
 * matching the stroke weight and square-cap precision of GateMark.
 */
export function ChevronLeftIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="se-icon"
      {...props}
    >
      <path
        d="M9.75 3.75L5.5 8l4.25 4.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function ChevronRightIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="se-icon"
      {...props}
    >
      <path
        d="M6.25 3.75L10.5 8l-4.25 4.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function ChevronDownIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="se-icon"
      {...props}
    >
      <path
        d="M3.75 6.25L8 10.5l4.25-4.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function InfoIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="se-icon"
      {...props}
    >
      <circle
        cx="8"
        cy="8"
        r="6.75"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M8 7.25v4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
      />
      <circle cx="8" cy="4.75" r="0.85" fill="currentColor" />
    </svg>
  );
}
