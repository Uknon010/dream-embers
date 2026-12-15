import type { SVGProps } from "react";

interface VesperMarkProps extends SVGProps<SVGSVGElement> {
  /** Accessible title rendered when the mark is not hidden from assistive tech. */
  title?: string;
}

/**
 * Custom geometric brand mark for Vesper ("Quiet Twilight Arch").
 * Inherits colour via `currentColor` so it adapts to monochrome, obsidian, and ember surfaces.
 */
export function VesperMark({ title, className, ...props }: VesperMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="currentColor"
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path d="M34.09 154 A98 98 0 1 1 221.91 154 H162 V110 A34 34 0 1 0 94 110 V154 H34.09 Z" />
      <path d="M44.93 178 H211.07 A98 98 0 0 1 44.93 178 Z" />
    </svg>
  );
}
