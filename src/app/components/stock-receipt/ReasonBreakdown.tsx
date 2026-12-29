import type { CSSProperties } from "react";
import { X } from "lucide-react";
import { ResourceMultiSelect } from "./ResourceMultiSelect";

// Why less stock arrived than expected. Several reasons can apply, each with its own quantity.
export const DISCREPANCY_REASONS = ["Damage in transit", "Damage in storage", "Lost in transit"] as const;
/** NEW: what happened to the rest of an Inter-Facility Transfer (PRD US3). */
export const TRANSFER_REASONS = ["Returned to sender", "Stock lost", "Stock damaged", "In transit (delayed shipment)", "Other"] as const;
export type DiscrepancyReason = string;
/** Selected reasons and the quantity entered for each. */
export type ReasonQuantities = Partial<Record<DiscrepancyReason, string>>;

const totalOf = (v: ReasonQuantities) =>
  Object.values(v).reduce((sum, q) => sum + (q && Number.isFinite(Number(q)) ? Number(q) : 0), 0);

/** Valid when at least one reason is ticked, each has a quantity above 0, and they add up to the shortfall. */
export function reasonsValid(v: ReasonQuantities, shortfall: number) {
  const entries = Object.entries(v);
  if (entries.length === 0) return false;
  const allFilled = entries.every(([, q]) => q != null && q.trim() !== "" && Number(q) > 0);
  return allFilled && totalOf(v) === shortfall;
}

type Props = {
  shortfall: number;
  unit: string;
  value: ReasonQuantities;
  onChange: (next: ReasonQuantities) => void;
  labelStyle: CSSProperties;
  required?: boolean;
  /** Reasons to offer; defaults to the stock discrepancy reasons. */
  options?: readonly string[];
  label?: string;
};

const text = { fontFamily: "Roboto, sans-serif" };
const inputStyle = { ...text, fontSize: "16px", color: "#0b0c0c" };

export function ReasonBreakdown({ shortfall, unit, value, onChange, labelStyle, required, options = DISCREPANCY_REASONS, label = "Reason for Discrepancy" }: Props) {
  const toggle = (r: DiscrepancyReason) => {
    const next = { ...value };
    if (r in next) delete next[r];
    else next[r] = "";
    onChange(next);
  };
  const total = totalOf(value);
  const anyTicked = Object.keys(value).length > 0;
  const allFilled = Object.values(value).every((q) => q != null && q.trim() !== "");
  const mismatch = anyTicked && allFilled && total !== shortfall;

  return (
    <fieldset className="flex flex-col gap-[4px] border-0 p-0 m-0 min-w-0">
      <legend className="p-0" style={labelStyle}>
        {label}{required && <span style={{ color: "#b91900" }}> *</span>}
      </legend>

      {/* Multi-select dropdown (same as Resource(s)) */}
      <ResourceMultiSelect
        options={[...options]}
        selected={options.filter((r) => r in value)}
        onToggle={(r) => toggle(r as DiscrepancyReason)}
        placeholder="Select reason(s)"
        removableChips
      />

      {/* One quantity under each selected reason */}
      {options.filter((r) => r in value).map((r) => (
        <div key={r} className="flex flex-col gap-[4px] bg-[#f5f5f5] border border-[#d6d5d4] rounded-[4px] p-[12px] mt-[4px]">
          <div className="flex items-center justify-between gap-[8px]">
            <span style={{ ...text, fontWeight: 700, fontSize: "14px", color: "#0b4b66" }}>{r}</span>
            <button
              type="button"
              onClick={() => toggle(r as DiscrepancyReason)}
              aria-label={`Remove ${r}`}
              className="flex items-center justify-center size-[24px] rounded-full hover:bg-[#e5e5e5]"
            >
              <X className="size-[18px] text-[#505a5f]" strokeWidth={2} />
            </button>
          </div>
          <label className="flex flex-col gap-[4px]">
          <span style={{ ...text, fontWeight: 500, fontSize: "14px", color: "#0b0c0c" }}>
            Quantity ({unit})<span style={{ color: "#b91900" }}> *</span>
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={value[r] ?? ""}
            onChange={(e) => onChange({ ...value, [r]: e.target.value })}
            placeholder="0"
            aria-label={`${r} quantity (${unit})`}
            className={`bg-white border rounded-[2px] px-[10px] py-[8px] outline-none focus:border-[#0b4b66] ${mismatch ? "border-[#b91900]" : "border-[#505a5f]"}`}
            style={inputStyle}
          />
          </label>
        </div>
      ))}

      {anyTicked && (
        <span role="status" style={{ ...text, fontSize: "12px", color: mismatch ? "#b91900" : "#505a5f" }}>
          {mismatch
            ? `Quantities must add up to ${shortfall.toLocaleString()} ${unit} (now ${total.toLocaleString()}).`
            : `${total.toLocaleString()} of ${shortfall.toLocaleString()} ${unit} accounted for.`}
        </span>
      )}
    </fieldset>
  );
}
