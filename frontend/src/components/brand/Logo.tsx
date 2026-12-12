import { env } from "@/utils";

interface LogoProps {
  /** "color" for light surfaces, "light" for dark surfaces. */
  variant?: "color" | "light";
  /** Height utility classes; width follows the logo's aspect ratio. */
  className?: string;
}

const SOURCES = {
  color: "/images/brand/fdealz-logo.png",
  light: "/images/brand/fdealz-logo-light.png",
} as const;

/** FDealz wordmark. Use this everywhere instead of referencing image files directly. */
export function Logo({ variant = "color", className = "h-8" }: LogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={SOURCES[variant]}
      alt={env.appName}
      width={692}
      height={192}
      className={`w-auto object-contain ${className}`}
    />
  );
}
