/** Where to go after sign-in: the ?redirect= path, if it stays on this site. */
export function getPostLoginPath(): string {
  const target = new URLSearchParams(window.location.search).get("redirect");
  if (!target) return "/dashboard";
  try {
    const url = new URL(target, window.location.origin);
    return url.origin === window.location.origin
      ? `${url.pathname}${url.search}`
      : "/dashboard";
  } catch {
    return "/dashboard";
  }
}
