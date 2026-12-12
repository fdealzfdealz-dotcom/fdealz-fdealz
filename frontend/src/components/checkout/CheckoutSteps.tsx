const STEPS = ["Cart", "Address & payment", "Order placed"];

/** Where the shopper is between the cart and the confirmation. */
export function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol
      aria-label="Checkout progress"
      className="mx-auto mb-7 flex max-w-xl items-start"
    >
      {STEPS.map((label, idx) => {
        const step = idx + 1;
        const done = step < current || current === STEPS.length;
        const active = step === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center gap-1.5 text-center"
          >
            {idx > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-[calc(50%+1rem)] top-4 h-0.5 w-[calc(100%-2rem)] -translate-y-1/2 ${
                  step <= current ? "bg-teal-700" : "bg-slate-200"
                }`}
              />
            )}
            <span
              className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                done || active
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white text-slate-500"
              }`}
            >
              {done ? "✓" : step}
            </span>
            <span
              className={`text-xs ${
                active ? "font-bold text-slate-900" : "text-slate-600"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
