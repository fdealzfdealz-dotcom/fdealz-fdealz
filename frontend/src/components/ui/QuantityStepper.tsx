interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  onChange,
  max = 99,
  disabled = false,
}: QuantityStepperProps) {
  const buttonClass =
    "flex h-9 w-9 items-center justify-center text-base text-slate-700 transition hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div
      role="group"
      aria-label="Quantity"
      className="inline-flex items-center overflow-hidden rounded-full border border-slate-300 bg-white"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
        className={buttonClass}
      >
        −
      </button>
      <span
        aria-live="polite"
        className="min-w-[2rem] text-center text-sm font-semibold"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={buttonClass}
      >
        +
      </button>
    </div>
  );
}
