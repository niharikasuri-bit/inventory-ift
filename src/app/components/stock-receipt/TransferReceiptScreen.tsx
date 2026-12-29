import { useState } from "react";
import type { Transaction } from "./data";
import { AppHeader } from "./AppHeader";
import { DiscrepancyTag } from "./DiscrepancyTag";
import { ReasonBreakdown, reasonsValid, TRANSFER_REASONS, type ReasonQuantities } from "./ReasonBreakdown";

/**
 * Stock Receipt Details for an Inter-Facility Transfer (PRD US3).
 * Per product: read-only Quantity sent by warehouse and a new Quantity received, filled in with the
 * quantity sent. If fewer arrived, "What happened to the rest?" uses the discrepancy tag and the
 * multi-select reason dropdown, a quantity under each reason, plus a required comment.
 * Only two actions: Accept Stock and Decline Stock (reason and comment).
 */

export type TransferOutcome = Record<string, number>;

type Props = {
  transaction: Transaction;
  onBack: () => void;
  onAccept: (received: TransferOutcome) => void;
  onDecline: () => void;
};

const font = { fontFamily: "Roboto, sans-serif" };
const labelStyle = { ...font, fontWeight: 500, fontSize: "14px", color: "#0b0c0c" };
const inputClass = "bg-white border border-[#505a5f] rounded-[2px] px-[10px] py-[8px] outline-none focus:border-[#0b4b66]";
const inputStyle = { ...font, fontSize: "16px", color: "#0b0c0c" };

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-[2px]">
      <span style={{ ...font, fontSize: "12px", color: "#505a5f" }}>{label}</span>
      <span style={{ ...font, fontWeight: 700, fontSize: "16px", color: "#0b0c0c" }}>{value}</span>
    </div>
  );
}

function Required() {
  return <span style={{ color: "#b91900" }}> *</span>;
}

export function TransferReceiptScreen({ transaction, onBack, onAccept, onDecline }: Props) {
  // Quantity received starts at the quantity sent, so a full delivery is one tap on Accept Stock
  const [received, setReceived] = useState<Record<string, string>>(
    Object.fromEntries(transaction.resources.map((r) => [r.id, String(r.quantity)])),
  );
  const [reasons, setReasons] = useState<Record<string, ReasonQuantities>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declineComment, setDeclineComment] = useState("");

  const qtyOf = (id: string) => {
    const v = received[id]?.trim() ?? "";
    return v === "" ? null : Number(v);
  };
  // Whole number from 1 up to the quantity sent
  const qtyError = (id: string, sent: number) => {
    const q = qtyOf(id);
    if (q == null) return "Enter the quantity received.";
    if (!Number.isInteger(q) || q < 1 || q > sent) return `Enter a whole number from 1 to ${sent}. If nothing arrived, use Decline Stock.`;
    return "";
  };
  const productValid = (id: string, sent: number) => {
    if (qtyError(id, sent)) return false;
    const q = qtyOf(id)!;
    if (q === sent) return true;
    return reasonsValid(reasons[id] ?? {}, sent - q) && (comments[id] ?? "").trim() !== "";
  };
  const canAccept = transaction.resources.every((r) => productValid(r.id, r.quantity));

  return (
    <div className="relative flex flex-col h-full bg-[#eee]">
      <AppHeader title="Receive Stock" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-[16px] pt-[8px] pb-[24px] flex flex-col gap-[16px]">
        {/* Details card, with the new Transaction type row */}
        <div className="bg-white rounded-[8px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.16)] p-[16px] flex flex-col gap-[12px]">
          <Field label="Transaction ID" value={transaction.id} />
          <Field label="Transaction Type" value="Inter-Facility Transfer" />
          <Field label="Sending Facility" value={transaction.from} />
          <Field label="Date Sent" value={transaction.received} />
        </div>

        {transaction.resources.map((r) => {
          const q = qtyOf(r.id);
          const err = qtyError(r.id, r.quantity);
          const short = !err && q != null && q < r.quantity ? r.quantity - q : 0;
          return (
            <div key={r.id} className="bg-white rounded-[8px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.16)] p-[16px] flex flex-col gap-[16px]">
              <span style={{ ...font, fontWeight: 700, fontSize: "18px", color: "#0b4b66" }}>{r.name}</span>

              {/* Quantity sent by warehouse: read-only */}
              <label className="flex flex-col gap-[4px]">
                <span style={labelStyle}>Quantity sent by warehouse</span>
                <input
                  type="number"
                  value={r.quantity}
                  readOnly
                  aria-readonly="true"
                  tabIndex={-1}
                  className="border border-[#d6d5d4] bg-[#f2f2f2] rounded-[2px] px-[10px] py-[8px] outline-none cursor-not-allowed"
                  style={inputStyle}
                />
              </label>

              {/* NEW: Quantity received, filled in with the quantity sent */}
              <label className="flex flex-col gap-[4px]">
                <span style={labelStyle}>
                  Quantity received<Required />
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={r.quantity}
                  value={received[r.id] ?? ""}
                  onChange={(e) => setReceived((m) => ({ ...m, [r.id]: e.target.value }))}
                  aria-invalid={!!err}
                  className={`${inputClass} ${err ? "!border-[#b91900]" : ""}`}
                  style={inputStyle}
                />
                {err && <span style={{ ...font, fontSize: "12px", color: "#b91900" }}>{err}</span>}
              </label>

              {/* Fewer arrived: discrepancy tag, then the reasons and a comment */}
              {short > 0 && (
                <>
                  <DiscrepancyTag diff={-short} unit={r.name} />
                  <ReasonBreakdown
                    shortfall={short}
                    unit={r.name}
                    value={reasons[r.id] ?? {}}
                    onChange={(v) => setReasons((m) => ({ ...m, [r.id]: v }))}
                    labelStyle={labelStyle}
                    options={TRANSFER_REASONS}
                    label="What happened to the rest?"
                    required
                  />
                  <label className="flex flex-col gap-[4px]">
                    <span style={labelStyle}>
                      Comment<Required />
                    </span>
                    <textarea
                      rows={2}
                      value={comments[r.id] ?? ""}
                      onChange={(e) => setComments((m) => ({ ...m, [r.id]: e.target.value }))}
                      className={`${inputClass} resize-none`}
                      style={inputStyle}
                    />
                  </label>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Only two actions, as on today's Stock Receipt Details */}
      <div className="shrink-0 bg-white p-[16px] flex gap-[12px]">
        <button
          type="button"
          onClick={() => setDeclining(true)}
          className="flex-1 flex items-center justify-center px-[16px] py-[8px] rounded-[4px] bg-white border border-[#c84c0e]"
          style={{ ...font, fontWeight: 500, fontSize: "18px", lineHeight: "24px", color: "#c84c0e" }}
        >
          Decline Stock
        </button>
        <button
          type="button"
          disabled={!canAccept}
          onClick={() => onAccept(Object.fromEntries(transaction.resources.map((r) => [r.id, qtyOf(r.id) ?? r.quantity])))}
          className="flex-1 flex items-center justify-center px-[16px] py-[8px] rounded-[4px]"
          style={{ ...font, fontWeight: 500, fontSize: "18px", lineHeight: "24px", color: "#ffffff", background: canAccept ? "#c84c0e" : "#d6a48c" }}
        >
          Accept Stock
        </button>
      </div>

      {/* Decline Stock: asks for a reason and a comment; the full quantity goes back to the sender */}
      {declining && (
        <div className="absolute inset-0 z-20 flex items-end bg-[rgba(11,12,12,0.5)]" role="dialog" aria-modal="true" aria-labelledby="decline-title">
          <div className="w-full bg-white rounded-t-[12px] p-[16px] flex flex-col gap-[16px]">
            <span id="decline-title" style={{ ...font, fontWeight: 700, fontSize: "20px", color: "#0b4b66" }}>
              Decline Stock
            </span>
            <span style={{ ...font, fontSize: "14px", color: "#505a5f" }}>
              Nothing is added to your stock. The full quantity goes back to {transaction.from} on their next sync.
            </span>
            <label className="flex flex-col gap-[4px]">
              <span style={labelStyle}>
                Reason<Required />
              </span>
              <input value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} className={inputClass} style={inputStyle} />
            </label>
            <label className="flex flex-col gap-[4px]">
              <span style={labelStyle}>
                Comment<Required />
              </span>
              <textarea rows={2} value={declineComment} onChange={(e) => setDeclineComment(e.target.value)} className={`${inputClass} resize-none`} style={inputStyle} />
            </label>
            <div className="flex gap-[12px]">
              <button
                type="button"
                onClick={() => setDeclining(false)}
                className="flex-1 py-[8px] rounded-[4px] bg-white border border-[#c84c0e]"
                style={{ ...font, fontWeight: 500, fontSize: "18px", color: "#c84c0e" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!declineReason.trim() || !declineComment.trim()}
                onClick={onDecline}
                className="flex-1 py-[8px] rounded-[4px]"
                style={{
                  ...font,
                  fontWeight: 500,
                  fontSize: "18px",
                  color: "#ffffff",
                  background: declineReason.trim() && declineComment.trim() ? "#c84c0e" : "#d6a48c",
                }}
              >
                Decline Stock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
