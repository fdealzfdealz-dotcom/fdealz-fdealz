/**
 * "Fly to cart": a copy of the product image swoops in an arc from where the
 * customer clicked into the navbar cart icon, shrinking as it goes; the icon
 * then bounces with a mint ring. Purely visual; the cart itself is updated
 * by the caller. Skipped for visitors who ask for reduced motion.
 */
export function flyToCart(source: Element | null, imageUrl: string | null): void {
  if (typeof window === "undefined" || !source) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const cart = document.querySelector<HTMLElement>('header a[href="/cart"]');
  if (!cart) return;
  const from = source.getBoundingClientRect();
  const to = cart.getBoundingClientRect();
  if (from.width === 0 || to.width === 0) return;

  // Start as a tile over the product image, at most 120px across
  const size = Math.min(120, from.width, from.height || from.width);
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const endX = to.left + to.width / 2 - size / 2;
  const endY = to.top + to.height / 2 - size / 2;
  const dx = endX - startX;
  const dy = endY - startY;
  // Lift above the straight line, so the flight is an arc
  const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    zIndex: "80",
    pointerEvents: "none",
    borderRadius: "18px",
    background: "#ffffff",
    boxShadow: "0 12px 30px -6px rgba(6, 51, 63, 0.45), 0 0 0 2px #45e8c7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    willChange: "transform, opacity",
  });
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "";
    Object.assign(img.style, { width: "84%", height: "84%", objectFit: "contain" });
    flyer.appendChild(img);
  } else {
    flyer.style.background = "#0f766e";
  }
  document.body.appendChild(flyer);

  const flight = flyer.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1, borderRadius: "18px" },
      {
        transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(0.6) rotate(-8deg)`,
        opacity: 1,
        offset: 0.45,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(12deg)`,
        opacity: 0.4,
        borderRadius: "50%",
      },
    ],
    { duration: 750, easing: "cubic-bezier(0.55, 0, 0.35, 1)", fill: "forwards" }
  );

  const finish = () => {
    flyer.remove();
    // Bounce the cart icon, with a mint ring rippling out
    cart.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.28) rotate(-8deg)", offset: 0.35 },
        { transform: "scale(0.92) rotate(4deg)", offset: 0.65 },
        { transform: "scale(1)" },
      ],
      { duration: 480, easing: "ease-out" }
    );
    cart.animate(
      [
        { boxShadow: "0 0 0 0 rgba(69, 232, 199, 0.75)" },
        { boxShadow: "0 0 0 12px rgba(69, 232, 199, 0)" },
      ],
      { duration: 600, easing: "ease-out" }
    );
  };
  flight.onfinish = finish;
  flight.oncancel = () => flyer.remove();
}
