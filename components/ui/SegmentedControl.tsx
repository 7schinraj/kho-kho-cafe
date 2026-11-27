type Option<T extends string> = { value: T; label: string; ariaLabel?: string };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  kind?: "tabs" | "radio";
  size?: "sm" | "md";
  className?: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  kind = "tabs",
  size = "md",
  className = "",
}: SegmentedControlProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const isRadio = kind === "radio";
  return (
    <div
      role={isRadio ? "radiogroup" : "tablist"}
      aria-label={label}
      className={`relative grid rounded-[10px] bg-black/[0.06] p-0.5 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 rounded-[8px] bg-white ring-1 ring-black/[0.04] transition-transform duration-200 ease-out"
        style={{
          width: `calc((100% - 4px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role={isRadio ? "radio" : "tab"}
            aria-checked={isRadio ? selected : undefined}
            aria-selected={isRadio ? undefined : selected}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={`relative z-10 rounded-[8px] font-medium transition-colors ${
              size === "sm" ? "h-10 px-3 text-[15px]" : "h-8 text-[13px]"
            } ${selected ? "text-ink" : "text-muted"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
