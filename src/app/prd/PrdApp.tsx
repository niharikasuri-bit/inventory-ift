import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Download, Menu, Search, Upload } from "lucide-react";
import { DiscrepancyTag } from "../components/stock-receipt/DiscrepancyTag";
import { ReasonBreakdown, reasonsValid, type ReasonQuantities } from "../components/stock-receipt/ReasonBreakdown";

/**
 * Inter-Facility Transfer app screens, drawn from the PRD prototypes (prd-images/):
 * sender: Manage Stock -> Transaction Details -> Stock Issue Details + Ready to submit? -> Success with MIN;
 * receiver: Stock Receipt Details (all arrived / fewer arrived / Decline Stock?) and the sender getting the rest back.
 * Only the "fewer arrived" part differs from the PRD: it uses the discrepancy tag and the multi-select reason dropdown.
 */

const C = {
  navy: "#0B4B66",
  orange: "#C84C0E",
  green: "#00703C",
  red: "#EB4C46",
  text: "#0B0C0C",
  grey: "#505A5F",
  page: "#EEEEEE",
  readonly: "#EFEFEF",
  border: "#505A5F",
  rowHi: "#FBEEE8",
};
const f = (size: number, weight = 400, color = C.text, family = "Roboto, sans-serif"): CSSProperties => ({
  fontFamily: family,
  fontSize: `${size}px`,
  fontWeight: weight,
  color,
});
const condensed = "'Roboto Condensed', Roboto, sans-serif";

type Store = "Dala" | "Fagge";
const STORE_NAME: Record<Store, string> = { Dala: "Dala LGA Store", Fagge: "Fagge LGA Store" };

// Issued to lists: Logistics / Reverse Logistics keep today's list; Inter-Facility Transfer lists peers only
// (LGA stores under Kano, own store excluded).
const TYPES = ["Logistics", "Reverse Logistics", "Inter-Facility Transfer"] as const;
type TxnType = (typeof TYPES)[number];
const PEERS: { name: string; boundary: string }[] = [
  { name: "Fagge LGA Store", boundary: "Fagge LGA" },
  { name: "Gwale LGA Store", boundary: "Gwale LGA" },
  { name: "Nassarawa LGA Store", boundary: "Nassarawa LGA" },
];
const TODAY_LIST: { name: string; boundary: string }[] = [
  { name: "Kano State Warehouse", boundary: "Kano" },
  { name: "Adakawa Health Facility", boundary: "Dala LGA" },
  { name: "Gwammaja Health Facility", boundary: "Dala LGA" },
];

// What happened to the rest (PRD labels). A return of shortfall can't be Returned to sender or Other.
const REST_REASONS = ["Lost in transit", "Damaged in transit", "In transit (delayed)", "Returned to sender", "Other"] as const;
const RETURN_REASONS = ["Lost in transit", "Damaged in transit", "In transit (delayed)"] as const;
const DECLINE_REASONS = ["Not needed, stock sufficient"];

type Receipt = {
  id: string;
  resource: string;
  min: string;
  from: string;
  type: "Inter-Facility Transfer" | "Return of shortfall";
  waybill: string;
  batch: string;
  expiry: string;
  sent: number;
};
// Pending receipts per store: Fagge gets Dala's transfer; Dala gets the 20 back from Fagge.
const RECEIPTS: Record<Store, Receipt[]> = {
  Fagge: [
    { id: "t1", resource: "Bednets", min: "89765431", from: "Dala LGA Store", type: "Inter-Facility Transfer", waybill: "WB-DAL-0412", batch: "BN-2026-118", expiry: "30 June 2029", sent: 200 },
  ],
  Dala: [
    { id: "t2", resource: "Bednets", min: "89765488", from: "Fagge LGA Store", type: "Return of shortfall", waybill: "WB-DAL-0412", batch: "BN-2026-118", expiry: "30 June 2029", sent: 20 },
  ],
};

type View =
  | { name: "manage" }
  | { name: "details" }
  | { name: "issue" }
  | { name: "issued" }
  | { name: "receipts" }
  | { name: "receipt"; id: string }
  | { name: "received"; declined: boolean };

// ---------------------------------------------------------------- shared bits

function Header({ store, onStore }: { store: Store; onStore: (s: Store) => void }) {
  return (
    <div className="shrink-0 h-[56px] flex items-center justify-between px-[16px]" style={{ background: C.navy }}>
      <Menu className="size-[24px] text-white" aria-hidden="true" />
      <label className="flex items-center gap-[4px] cursor-pointer">
        <span className="sr-only">Store</span>
        <select
          value={store}
          onChange={(e) => onStore(e.target.value as Store)}
          className="appearance-none bg-transparent outline-none text-right cursor-pointer"
          style={f(14, 500, "#FFFFFF")}
        >
          <option value="Dala" style={{ color: C.text }}>Dala</option>
          <option value="Fagge" style={{ color: C.text }}>Fagge</option>
        </select>
        <ChevronDown className="size-[16px] text-white" aria-hidden="true" />
      </label>
    </div>
  );
}

function BackHelp({ onBack }: { onBack?: () => void }) {
  return (
    <div className="shrink-0 flex items-center justify-between px-[16px] py-[10px]">
      <button type="button" onClick={onBack} className="flex items-center gap-[4px]" style={f(14, 400, C.text)} disabled={!onBack}>
        <span aria-hidden="true" style={{ fontSize: 10 }}>◀</span> Back
      </button>
      <span className="flex items-center gap-[6px]" style={f(16, 400, C.orange)}>
        Help
        <span className="size-[20px] rounded-full border-2 flex items-center justify-center" style={{ borderColor: C.orange, ...f(12, 700, C.orange) }}>?</span>
      </span>
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white mx-[8px] p-[16px] flex flex-col gap-[16px] ${className}`}>{children}</div>;
}

function Title({ children }: { children: ReactNode }) {
  return <h1 style={f(28, 700, C.text, condensed)}>{children}</h1>;
}

function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <span style={f(16, 400, C.text)}>
      {children}
      {required && <span style={{ color: C.red }}> *</span>}
    </span>
  );
}

function ReadOnly({ label, value }: { label: string; value: string | number }) {
  return (
    <label className="flex flex-col gap-[6px]">
      <Label required>{label}</Label>
      <input readOnly tabIndex={-1} aria-readonly="true" value={value} className="px-[12px] py-[10px] border outline-none" style={{ ...f(16, 400, "#787878"), background: C.readonly, borderColor: "#D6D5D4" }} />
    </label>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-[12px] items-start">
      <span style={f(15, 700, C.text)}>{k}</span>
      <span style={f(15, 400, C.text)}>{v}</span>
    </div>
  );
}

function TypeTag({ children }: { children: string }) {
  return (
    <span className="inline-block px-[6px] py-[2px] rounded-[2px]" style={{ ...f(12, 400, "#0057BD"), background: "#DEEFFF" }}>
      {children}
    </span>
  );
}

const inputCls = "w-full px-[12px] py-[10px] border bg-white outline-none focus:border-[#C84C0E]";
const inputSt = { ...f(16), borderColor: C.border };

function PrimaryBtn({ children, onClick, disabled, color = C.orange }: { children: ReactNode; onClick?: () => void; disabled?: boolean; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full py-[10px] rounded-[2px] disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ ...f(18, 500, "#FFFFFF"), background: color }}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- sender

function ManageStock({ onReceipt, onIssue, balance }: { onReceipt: () => void; onIssue: () => void; balance: number }) {
  const Action = ({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick: () => void }) => (
    <button type="button" onClick={onClick} className="bg-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] p-[16px] flex items-center gap-[12px] text-left w-full">
      <span className="self-start text-[#C84C0E]">{icon}</span>
      <span className="flex-1 flex flex-col gap-[4px]">
        <span style={f(18, 700, C.text)}>{title}</span>
        <span style={f(13, 400, C.grey)}>{text}</span>
      </span>
      <span className="size-[32px] rounded-full flex items-center justify-center shrink-0" style={{ background: C.orange }}>
        <ArrowRight className="size-[18px] text-white" aria-hidden="true" />
      </span>
    </button>
  );
  return (
    <div className="px-[8px] flex flex-col gap-[16px]">
      <div className="px-[8px]"><Title>Manage Stock</Title></div>
      <div className="bg-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] p-[12px] flex flex-col gap-[8px]">
        <span className="text-center" style={f(14, 400, C.grey)}>Stock Balance</span>
        <div className="h-[6px] rounded-full bg-[#D6D5D4] mx-[16px] overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, (balance / 2000) * 100)}%`, background: C.green }} />
        </div>
        <span style={f(14, 400, C.green)}>{balance.toLocaleString()} Bednets</span>
      </div>
      <Action icon={<Download className="size-[22px]" />} title="Record Stock Receipt" text="Create records for stock received at the warehouse" onClick={onReceipt} />
      <Action icon={<Upload className="size-[22px]" />} title="Record Stock Issued" text="Create records for stock sent out from the warehouse" onClick={onIssue} />
    </div>
  );
}

function TransactionDetails({ store, type, setType, issuedTo, setIssuedTo, onNext }: {
  store: Store;
  type: TxnType | "";
  setType: (t: TxnType) => void;
  issuedTo: string;
  setIssuedTo: (s: string) => void;
  onNext: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const own = STORE_NAME[store];
  const list = (type === "Inter-Facility Transfer" ? PEERS : TODAY_LIST).filter((s) => s.name !== own && s.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="flex-1 overflow-y-auto pb-[16px]">
        <Card>
          <Title>Transaction Details</Title>
          <label className="flex flex-col gap-[6px]">
            <Label required>Select product</Label>
            <div className="relative">
              <select className={`${inputCls} appearance-none`} style={inputSt} defaultValue="Bednets">
                <option>Bednets</option>
              </select>
              <ChevronDown className="absolute right-[12px] top-1/2 -translate-y-1/2 size-[18px] pointer-events-none" aria-hidden="true" />
            </div>
          </label>

          <fieldset className="flex flex-col gap-[6px]">
            <legend className="mb-[6px]"><Label required>Transaction Type</Label></legend>
            <div className="flex flex-col">
              {TYPES.map((t) => (
                <label key={t} className="flex items-center gap-[12px] py-[8px] cursor-pointer">
                  <input
                    type="radio"
                    name="txn-type"
                    checked={type === t}
                    onChange={() => {
                      setType(t);
                      setIssuedTo(""); // changing the type clears the receiver
                      setQ("");
                    }}
                    className="size-[20px]"
                    style={{ accentColor: C.orange }}
                  />
                  <span style={f(16)}>{t}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Issued to: searchable dropdown; the list opens on focus or typing and closes on pick */}
          <div className="flex flex-col gap-[6px]">
            <Label required>Issued to</Label>
            <div className="relative">
              <input
                role="combobox"
                aria-expanded={open}
                aria-controls="issued-to-list"
                aria-label="Issued to"
                disabled={!type}
                value={open ? q : issuedTo}
                onFocus={() => {
                  setQ("");
                  setOpen(true);
                }}
                onChange={(e) => {
                  setQ(e.target.value);
                  setOpen(true);
                }}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                placeholder="Search store"
                className={`${inputCls} pr-[40px] disabled:bg-[#F2F2F2] disabled:cursor-not-allowed`}
                style={{ ...inputSt, borderColor: open ? C.orange : C.border }}
              />
              <Search className="absolute right-[12px] top-1/2 -translate-y-1/2 size-[18px] pointer-events-none" aria-hidden="true" />
              {open && type && (
                <ul id="issued-to-list" role="listbox" className="absolute left-0 right-0 top-full mt-[2px] z-10 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.2)] max-h-[220px] overflow-y-auto">
                  {list.length === 0 && <li className="px-[12px] py-[10px]" style={f(14, 400, C.grey)}>No stores found</li>}
                  {list.map((s) => {
                    const on = issuedTo === s.name;
                    return (
                      <li
                        key={s.name}
                        role="option"
                        aria-selected={on}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setIssuedTo(s.name);
                          setOpen(false);
                        }}
                        className="px-[12px] py-[8px] border-b border-[#EEEEEE] cursor-pointer hover:bg-[#FBEEE8] flex items-center justify-between"
                        style={{ background: on ? C.rowHi : undefined }}
                      >
                        <span className="flex flex-col">
                          <span style={f(15)}>{s.name}</span>
                          <span style={f(12, 400, C.grey)}>{s.boundary}</span>
                        </span>
                        {on && <Check className="size-[18px]" style={{ color: C.orange }} aria-hidden="true" />}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
      <div className="shrink-0 p-[8px] bg-white">
        <PrimaryBtn onClick={onNext} disabled={!type || !issuedTo}>Next</PrimaryBtn>
      </div>
    </>
  );
}

function StockIssueDetails({ issuedTo, balance, onSubmit }: { issuedTo: string; balance: number; onSubmit: (qty: number) => void }) {
  const [waybill, setWaybill] = useState("WB-DAL-0412");
  const [qty, setQty] = useState("");
  const [confirm, setConfirm] = useState(false);
  const n = Number(qty);
  const over = qty !== "" && n > balance;
  const valid = waybill.trim() !== "" && qty !== "" && Number.isInteger(n) && n > 0 && !over;
  return (
    <>
      <div className="flex-1 overflow-y-auto flex flex-col gap-[16px] pb-[16px]">
        {/* Product tab attached to the top of the Stock Issue Details card */}
        <div className="mx-[8px] flex flex-col">
          <div role="tablist" aria-label="Products" className="flex bg-white border-b border-[#D6D5D4]">
            <span role="tab" aria-selected="true" className="px-[20px] py-[10px] border-b-[3px] -mb-px" style={{ ...f(15, 500, C.orange), borderColor: C.orange }}>
              Bednets
            </span>
          </div>
          <div className="bg-white p-[16px] flex flex-col gap-[16px]">
            <Title>Stock Issue Details</Title>
            <Row k="Resource" v="Bednets" />
            <Row k="Issued To" v={issuedTo} />
            <Row k="MRN number" v="89765431" />
          </div>
        </div>
        <Card>
          <Title>Stock Details</Title>
          <label className="flex flex-col gap-[6px]">
            <Label required>Waybill number</Label>
            <input value={waybill} onChange={(e) => setWaybill(e.target.value)} className={inputCls} style={inputSt} />
          </label>
          <label className="flex flex-col gap-[6px]">
            <Label required>Quantity of Bednets to be sent</Label>
            <input type="number" inputMode="numeric" min={1} value={qty} onChange={(e) => setQty(e.target.value)} aria-invalid={over} className={inputCls} style={{ ...inputSt, borderColor: over ? "#B91900" : C.border }} />
            <span style={f(13, 400, over ? "#B91900" : C.grey)}>
              {over ? `You can send at most ${balance.toLocaleString()} Bednets.` : `Balance: ${balance.toLocaleString()} Bednets`}
            </span>
          </label>
        </Card>
      </div>
      <div className="shrink-0 p-[8px] bg-white">
        <PrimaryBtn onClick={() => setConfirm(true)} disabled={!valid}>Next</PrimaryBtn>
      </div>
      {confirm && (
        <div className="absolute inset-0 z-20 flex items-center justify-center px-[16px] bg-[rgba(0,0,0,0.55)]" role="dialog" aria-modal="true" aria-labelledby="rts">
          <div className="bg-white p-[16px] flex flex-col gap-[12px] w-full">
            <h2 id="rts" style={f(24, 700, C.text, condensed)}>Ready to submit?</h2>
            <p style={f(15)}>Make sure you review all details before clicking on the Submit button. Click on the Cancel button to go back to the previous page.</p>
            <PrimaryBtn onClick={() => onSubmit(n)}>Submit</PrimaryBtn>
            <button type="button" onClick={() => setConfirm(false)} style={f(16, 400, C.orange)}>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}

function Success({ title, numberLabel, number, text, primary, secondary, onPrimary, onSecondary }: {
  title: string;
  numberLabel?: string;
  number?: string;
  text: string;
  primary: string;
  secondary: string;
  onPrimary: () => void;
  onSecondary: () => void;
}) {
  return (
    <div className="p-[8px] flex flex-col">
      <div className="flex flex-col items-center gap-[12px] px-[16px] py-[20px] text-center" style={{ background: C.green }}>
        <h1 style={f(30, 700, "#FFFFFF", condensed)}>{title}</h1>
        <span className="size-[36px] rounded-full bg-white flex items-center justify-center">
          <Check className="size-[22px]" style={{ color: C.green }} strokeWidth={3} aria-hidden="true" />
        </span>
        {number && (
          <span className="flex flex-col">
            <span style={f(16, 500, "#FFFFFF")}>{numberLabel}</span>
            <span style={f(22, 700, "#FFFFFF")}>{number}</span>
          </span>
        )}
      </div>
      <div className="bg-white p-[8px] flex flex-col gap-[10px]">
        <p style={f(13, 400, C.grey)}>{text}</p>
        <PrimaryBtn onClick={onPrimary}>{primary}</PrimaryBtn>
        <button type="button" onClick={onSecondary} className="w-full py-[9px] border bg-white" style={{ ...f(18, 500, C.orange), borderColor: C.orange }}>
          {secondary}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- receiver

function Receipts({ list, onOpen }: { list: Receipt[]; onOpen: (id: string) => void }) {
  return (
    <div className="px-[8px] flex flex-col gap-[16px]">
      <div className="px-[8px]"><Title>Pending Receipts</Title></div>
      {list.length === 0 && <p className="px-[8px]" style={f(15, 400, C.grey)}>No pending receipts.</p>}
      {list.map((r) => (
        <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="bg-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] p-[16px] flex flex-col gap-[8px] text-left">
          <span style={f(17, 700, C.text)}>{r.from}</span>
          <TypeTag>{r.type}</TypeTag>
          <span style={f(14, 400, C.grey)}>
            {r.resource} · {r.sent} · Material Issue number {r.min}
          </span>
        </button>
      ))}
    </div>
  );
}

function StockReceiptDetails({ r, onAccept, onDecline }: { r: Receipt; onAccept: (received: number) => void; onDecline: () => void }) {
  // Quantity received starts at the quantity sent, so a full delivery is one tap on Accept Stock
  const [got, setGot] = useState(String(r.sent));
  const [rest, setRest] = useState<ReasonQuantities>({});
  const [comments, setComments] = useState("");
  const [declining, setDeclining] = useState(false);
  const [dReason, setDReason] = useState("");
  const [dComments, setDComments] = useState("");

  const n = Number(got);
  const bad = got.trim() === "" || !Number.isInteger(n) || n < 1 || n > r.sent;
  const short = !bad && n < r.sent ? r.sent - n : 0;
  const canAccept = !bad && (short === 0 || (reasonsValid(rest, short) && comments.trim() !== ""));
  const reasons = r.type === "Return of shortfall" ? RETURN_REASONS : REST_REASONS;

  return (
    <>
      <div className="flex-1 overflow-y-auto flex flex-col gap-[16px] pb-[16px]">
        <Card>
          <Title>Stock Receipt Details</Title>
          <Row k="Resource" v={r.resource} />
          <Row k="Material Issue number" v={r.min} />
          <Row k="Received From" v={r.from} />
          <Row k="Transaction type" v={<TypeTag>{r.type}</TypeTag>} />
        </Card>
        <Card>
          <Title>Stock Details</Title>
          <ReadOnly label="Waybill number" value={r.waybill} />
          <ReadOnly label="Batch number" value={r.batch} />
          <ReadOnly label="Expiry" value={r.expiry} />
          <ReadOnly label={`Quantity of ${r.resource} sent by warehouse`} value={r.sent} />
          <label className="flex flex-col gap-[6px]">
            <Label required>{`Quantity of ${r.resource} received`}</Label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={r.sent}
              value={got}
              onChange={(e) => setGot(e.target.value)}
              aria-invalid={bad}
              className={inputCls}
              style={{ ...inputSt, borderColor: bad ? "#B91900" : short ? C.orange : C.border }}
            />
            {bad && <span style={f(13, 400, "#B91900")}>{`Enter a whole number from 1 to ${r.sent}. If nothing arrived, use Decline Stock.`}</span>}
          </label>

          {/* Fewer arrived: the discrepancy tag and the multi-select reasons, a quantity under each */}
          {short > 0 && (
            <>
              <DiscrepancyTag diff={-short} unit={r.resource} />
              <ReasonBreakdown
                shortfall={short}
                unit={r.resource}
                value={rest}
                onChange={setRest}
                labelStyle={f(16)}
                options={reasons}
                label="Reason for missing stock"
                required
              />
            </>
          )}

          <label className="flex flex-col gap-[6px]">
            <Label required={short > 0}>Comments</Label>
            <textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} className={`${inputCls} resize-none`} style={inputSt} />
          </label>
        </Card>
      </div>

      <div className="shrink-0 p-[8px] bg-white flex flex-col gap-[8px]">
        <PrimaryBtn color={C.green} onClick={() => onAccept(n)} disabled={!canAccept}>Accept Stock</PrimaryBtn>
        <PrimaryBtn color={C.red} onClick={() => setDeclining(true)}>Decline Stock</PrimaryBtn>
      </div>

      {declining && (
        <div className="absolute inset-0 z-20 flex items-center justify-center px-[16px] bg-[rgba(0,0,0,0.55)]" role="dialog" aria-modal="true" aria-labelledby="dcl">
          <div className="bg-white p-[12px] flex flex-col gap-[12px] w-full">
            <h2 id="dcl" style={f(22, 700, C.text, condensed)}>Decline Stock?</h2>
            <p style={f(14)}>
              All {r.sent} {r.resource} go back to {r.from}’s balance on their next sync. Nothing is added to yours.
            </p>
            <label className="flex flex-col gap-[6px]">
              <Label required>Reason</Label>
              <div className="relative">
                <select value={dReason} onChange={(e) => setDReason(e.target.value)} className={`${inputCls} appearance-none`} style={inputSt}>
                  <option value="">Select reason</option>
                  {DECLINE_REASONS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-[12px] top-1/2 -translate-y-1/2 size-[18px] pointer-events-none" aria-hidden="true" />
              </div>
            </label>
            <label className="flex flex-col gap-[6px]">
              <Label required>Comments</Label>
              <textarea rows={2} value={dComments} onChange={(e) => setDComments(e.target.value)} className={`${inputCls} resize-none`} style={inputSt} />
            </label>
            <PrimaryBtn color={C.red} onClick={onDecline} disabled={!dReason || !dComments.trim()}>Decline Stock</PrimaryBtn>
            <button type="button" onClick={() => setDeclining(false)} style={f(15, 400, C.orange)}>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- app

export default function PrdApp() {
  const [store, setStore] = useState<Store>("Dala");
  const [view, setView] = useState<View>({ name: "manage" });
  const [balance, setBalance] = useState<Record<Store, number>>({ Dala: 1490, Fagge: 860 });
  const [pending, setPending] = useState(RECEIPTS);
  const [type, setType] = useState<TxnType | "">("");
  const [issuedTo, setIssuedTo] = useState("");

  const switchStore = (s: Store) => {
    setStore(s);
    setView({ name: "manage" });
  };
  const back = (): (() => void) | undefined => {
    switch (view.name) {
      case "details":
      case "receipts":
        return () => setView({ name: "manage" });
      case "issue":
        return () => setView({ name: "details" });
      case "receipt":
        return () => setView({ name: "receipts" });
      default:
        return undefined;
    }
  };
  const closeReceipt = (id: string, declined: boolean) => {
    setPending((p) => ({ ...p, [store]: p[store].filter((x) => x.id !== id) }));
    setView({ name: "received", declined });
  };

  const showBackRow = view.name !== "issued" && view.name !== "received";
  const receipt = view.name === "receipt" ? pending[store].find((x) => x.id === view.id) : undefined;

  return (
    <div className="size-full flex items-center justify-center bg-[#c9ccd1]">
      <div className="relative w-full max-w-[360px] h-full max-h-[800px] flex flex-col overflow-hidden shadow-xl" style={{ background: C.page }}>
        <Header store={store} onStore={switchStore} />
        {showBackRow && <BackHelp onBack={back()} />}

        {view.name === "manage" && (
          <ManageStock
            balance={balance[store]}
            onReceipt={() => setView({ name: "receipts" })}
            onIssue={() => {
              setType("");
              setIssuedTo("");
              setView({ name: "details" });
            }}
          />
        )}
        {view.name === "details" && (
          <TransactionDetails store={store} type={type} setType={setType} issuedTo={issuedTo} setIssuedTo={setIssuedTo} onNext={() => setView({ name: "issue" })} />
        )}
        {view.name === "issue" && (
          <StockIssueDetails
            issuedTo={issuedTo}
            balance={balance[store]}
            onSubmit={(q) => {
              setBalance((b) => ({ ...b, [store]: b[store] - q })); // the sender's balance drops at once
              setView({ name: "issued" });
            }}
          />
        )}
        {view.name === "issued" && (
          <Success
            title="Material issued successfully"
            numberLabel="MIN Number"
            number="89765431"
            text="Material issue has been created successfully and the MIN number is generated."
            primary="View Transaction"
            secondary="Create New Transaction"
            onPrimary={() => setView({ name: "manage" })}
            onSecondary={() => {
              setType("");
              setIssuedTo("");
              setView({ name: "details" });
            }}
          />
        )}
        {view.name === "receipts" && <Receipts list={pending[store]} onOpen={(id) => setView({ name: "receipt", id })} />}
        {view.name === "receipt" && receipt && (
          <StockReceiptDetails
            key={receipt.id}
            r={receipt}
            onAccept={(q) => {
              setBalance((b) => ({ ...b, [store]: b[store] + q })); // only the quantity received is credited
              closeReceipt(receipt.id, false);
            }}
            onDecline={() => closeReceipt(receipt.id, true)}
          />
        )}
        {view.name === "received" && (
          <Success
            title={view.declined ? "Stock declined" : "Material received successfully"}
            text={view.declined ? "Nothing was added to your stock. The full quantity goes back to the sending store on their next sync." : "The stock receipt has been recorded."}
            primary="View Pending Receipts"
            secondary="Go to Manage Stock"
            onPrimary={() => setView({ name: "receipts" })}
            onSecondary={() => setView({ name: "manage" })}
          />
        )}
      </div>
    </div>
  );
}
