import type { ReactNode } from "react";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * Reusable layout container for page sections.
 */
export function Container({ children, className = "" }: ContainerProps) {
  return <div className={`mx-auto w-full px-4 ${className}`}>{children}</div>;
}
