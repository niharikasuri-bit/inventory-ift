import { useState, type CSSProperties, type ReactNode } from "react";
import {
  ChevronDown,
  Circle,
  FileText,
  Home,
  MessageSquare,
  Plus,
  RotateCw,
  Search,
  Share2,
  Download,
  SquareStack,
  Truck,
  Upload,
  X,
  ClipboardList,
} from "lucide-react";
import { DiscrepancyTag } from "../components/stock-receipt/DiscrepancyTag";
import { ReasonBreakdown, reasonsValid, type ReasonQuantities } from "../components/stock-receipt/ReasonBreakdown";

/**
 * Web side of Inter-Facility Transfer, drawn from the PRD web prototypes (prd-images/):
 * Commodity Management Module > Transaction Summary (type filter + count), New Shipment > Ship Commodity
 * (Transaction type, peers in To), Pending Transactions > Accept Transfer / Reject.
 * Only the "fewer arrived" part differs from the PRD: discrepancy tag + multi-select reasons, a quantity each.
 */

const C = {
  navy: "#0B4B66",
  side: "#22475F",
  orange: "#C84C0E",
  text: "#0B0C0C",
  grey: "#505A5F",
  page: "#EEEEEE",
  cardBorder: "#EFC0A8",
  link: "#1D70B8",
  rowHi: "#E6EFF8",
  rowAlt: "#F5F5F5",
  tagBg: "#DEEFFF",
  tagText: "#0057BD",
};
const f = (size: number, weight = 400, color = C.text, family = "Roboto, sans-serif"): CSSProperties => ({
  fontFamily: family,
  fontSize: `${size}px`,
  fontWeight: weight,
  color,
});
const condensed = "'Roboto Condensed', Roboto, sans-serif";

type Type = "Logistics" | "Reverse - Logistics" | "Inter-Facility Transfer";
type Txn = { trn: string; date: string; from: string; to: string; by: string; status: string; qty: number; type: Type };

const INITIAL_TXNS: Txn[] = [
  { trn: "FSGAJ", date: "Dec 23, 2026 11:43 AM", from: "Dala LGA Store", to: "Fagge LGA Store", by: "Musa Bello", status: "In-transit", qty: 200, type: "Inter-Facility Transfer" },
  { trn: "EYUSG", date: "Dec 23, 2026 09:31 AM", from: "Kano State Warehouse", to: "Gwale LGA Store", by: "Hakeem Olajuwon", status: "Completed", qty: 1500, type: "Logistics" },
  { trn: "FHARY", date: "Dec 22, 2026 01:23 PM", from: "Kofar Mazugal HF", to: "Gwammaja HF", by: "Aisha Sani", status: "Completed", qty: 40, type: "Inter-Facility Transfer" },
  { trn: "WTSYU", date: "Dec 22, 2026 11:02 AM", from: "Kumbotso LGA Store", to: "Kano State Warehouse", by: "Funmi Sesan", status: "Completed", qty: 150, type: "Reverse - Logistics" },
  { trn: "MNZHS", date: "Dec 21, 2026 04:10 PM", from: "Kano State Warehouse", to: "Dala LGA Store", by: "Hassan Hyet", status: "Rejected", qty: 75, type: "Logistics" },
];
type Pending = { trn: string; date: string; by: string; to: string; createdBy: string; qty: number; type: Type };
const INITIAL_PENDING: Pending[] = [
  { trn: "FSGAJ", date: "Dec 23, 2026 11:43 AM", by: "Dala LGA Store", to: "Fagge LGA Store", createdBy: "Musa Bello", qty: 200, type: "Inter-Facility Transfer" },
  { trn: "KWYST", date: "Dec 22, 2026 10:15 AM", by: "Ungogo LGA Store", to: "Fagge LGA Store", createdBy: "Kafayat Abdul", qty: 60, type: "Reverse - Logistics" },
];
const PEERS = [
  { name: "Fagge LGA Store", boundary: "Fagge LGA" },
  { name: "Gwale LGA Store", boundary: "Gwale LGA" },
  { name: "Nassarawa LGA Store", boundary: "Nassarawa LGA" },
];
const TODAY_TO = [
  { name: "Kano State Warehouse", boundary: "Kano" },
  { name: "Adakawa Health Facility", boundary: "Dala LGA" },
];
const REST_REASONS = ["Lost in transit", "Damaged in transit", "In transit (delayed)", "Returned to sender", "Other"] as const;

// ---------------------------------------------------------------- shared

function TypeCell({ type }: { type: Type }) {
  return type === "Inter-Facility Transfer" ? (
    <span className="inline-block px-[6px] py-[2px]" style={{ ...f(13, 400, C.tagText), background: C.tagBg }}>
      Inter-Facility
      <br />
      Transfer
    </span>
  ) : (
    <span style={f(13)}>{type}</span>
  );
}

function OutlineBtn({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="px-[14px] py-[7px] border bg-white flex items-center gap-[6px]" style={{ ...f(15, 500, C.orange), borderColor: C.orange }}>
      {children}
    </button>
  );
}

function Modal({ title, icon, onClose, children, width = 600 }: { title: string; icon?: ReactNode; onClose: () => void; children: ReactNode; width?: number }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(0,0,0,0.5)] p-[16px]" role="dialog" aria-modal="true" aria-labelledby="web-modal-title">
      <div className="bg-white rounded-[8px] p-[24px] flex flex-col gap-[14px] max-h-full overflow-y-auto" style={{ width }}>
        <div className="flex items-center justify-between">
          <h2 id="web-modal-title" className="flex items-center gap-[10px]" style={f(26, 700, icon ? C.navy : C.text, condensed)}>
            {icon}
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X className="size-[22px]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const fieldCls = "w-full px-[12px] py-[9px] border bg-white outline-none focus:border-[#C84C0E]";
const fieldSt = { ...f(15), borderColor: C.grey };

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-[4px]">
      <span style={f(15, 500)}>
        {label}
        {required && <span style={{ color: "#B91900" }}> *</span>}
      </span>
      {children}
    </label>
  );
}

function SelectBox({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldCls} appearance-none pr-[36px]`} style={fieldSt}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="absolute right-[12px] top-1/2 -translate-y-1/2 size-[18px] pointer-events-none" aria-hidden="true" />
    </div>
  );
}

// ---------------------------------------------------------------- Ship Commodity

function ShipCommodity({ onClose, onShip }: { onClose: () => void; onShip: (t: Txn) => void }) {
  const [waybill, setWaybill] = useState("WB-DAL-0412");
  const [type, setType] = useState<"Issue" | "Inter-Facility Transfer">("Issue");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("200");
  const list = type === "Inter-Facility Transfer" ? PEERS : TODAY_TO;
  const n = Number(qty);
  const valid = waybill.trim() && to && Number.isInteger(n) && n > 0;
  return (
    <Modal title="Ship Commodity" icon={<Truck className="size-[26px]" />} onClose={onClose}>
      <Field label="Waybill Number">
        <input value={waybill} onChange={(e) => setWaybill(e.target.value)} className={fieldCls} style={fieldSt} />
      </Field>
      <Field label="Transaction type">
        <SelectBox
          value={type}
          onChange={(v) => {
            setType(v as typeof type);
            setTo(""); // choosing a type clears To
          }}
          options={["Issue", "Inter-Facility Transfer"]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-[16px] p-[16px] border border-[#E0E0E0] rounded-[4px] bg-[#FAFAFA]">
        <Field label="From">
          <input readOnly tabIndex={-1} value="Dala LGA Store" className={fieldCls} style={{ ...fieldSt, background: "#EFEFEF", borderColor: "#D6D5D4", color: "#505A5F" }} />
        </Field>
        <div className="flex flex-col gap-[4px]">
          <span style={f(15, 500)}>
            To<span style={{ color: "#B91900" }}> *</span>
          </span>
          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-label={`To${to ? `: ${to}` : ""}`}
              onClick={() => setOpen((o) => !o)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              className={`${fieldCls} flex items-center justify-between text-left`}
              style={{ ...fieldSt, borderColor: open ? C.orange : C.grey }}
            >
              <span style={f(15, 400, to ? C.text : "#787878")}>{to || "Select Staff or Warehouse"}</span>
              <ChevronDown className="size-[18px]" aria-hidden="true" />
            </button>
            {open && (
              <ul role="listbox" className="absolute left-0 right-0 top-full mt-[2px] z-10 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
                {list.map((s) => (
                  <li
                    key={s.name}
                    role="option"
                    aria-selected={to === s.name}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setTo(s.name);
                      setOpen(false);
                    }}
                    className="px-[12px] py-[8px] border-b border-[#EEEEEE] cursor-pointer hover:bg-[#FBEEE8]"
                    style={{ background: to === s.name ? "#FBEEE8" : undefined }}
                  >
                    <span className="flex flex-col">
                      <span style={f(15)}>{s.name}</span>
                      <span style={f(12, 400, C.grey)}>{s.boundary}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <div className="p-[16px] border border-[#E0E0E0] rounded-[4px] bg-[#FAFAFA] flex flex-col gap-[10px]">
        <span style={f(16, 700)}>Commodity Specifications</span>
        <div className="grid grid-cols-[1fr_140px_auto] gap-[12px] items-end">
          <Field label="Commodity">
            <SelectBox value="Bednets" onChange={() => {}} options={["Bednets"]} />
          </Field>
          <Field label="Quantity">
            <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={fieldCls} style={fieldSt} />
          </Field>
          <OutlineBtn>
            <Plus className="size-[16px]" /> Add
          </OutlineBtn>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-[16px]">
        <button type="button" onClick={onClose} className="py-[10px] border bg-white" style={{ ...f(18, 500, C.orange), borderColor: C.orange }}>
          Cancel
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onShip({
              trn: "NEWTR",
              date: "Dec 29, 2026 06:30 PM",
              from: "Dala LGA Store",
              to,
              by: "Musa Bello",
              status: "In-transit",
              qty: n,
              type: type === "Inter-Facility Transfer" ? "Inter-Facility Transfer" : "Logistics",
            })
          }
          className="py-[10px] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ ...f(18, 500, "#FFFFFF"), background: C.orange }}
        >
          Ship Commodity
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- Accept / Reject

function AcceptTransfer({ p, onClose, onConfirm }: { p: Pending; onClose: () => void; onConfirm: () => void }) {
  const [got, setGot] = useState(String(p.qty));
  const [rest, setRest] = useState<ReasonQuantities>({});
  const [comments, setComments] = useState("");
  const n = Number(got);
  const bad = got.trim() === "" || !Number.isInteger(n) || n < 1 || n > p.qty;
  const short = !bad && n < p.qty ? p.qty - n : 0;
  const ok = !bad && (short === 0 || (reasonsValid(rest, short) && comments.trim() !== ""));
  return (
    <Modal title="Accept Transfer" onClose={onClose} width={460}>
      <p style={f(15)}>
        {p.by} sent {p.qty} Bednets (TRN {p.trn}).
      </p>
      <Field label="Quantity received" required>
        <input
          type="number"
          min={1}
          max={p.qty}
          value={got}
          onChange={(e) => setGot(e.target.value)}
          aria-invalid={bad}
          className={fieldCls}
          style={{ ...fieldSt, borderColor: bad ? "#B91900" : short ? C.orange : C.grey }}
        />
        {bad && <span style={f(13, 400, "#B91900")}>{`Enter a whole number from 1 to ${p.qty}. If nothing arrived, use Reject.`}</span>}
      </Field>

      {/* Fewer arrived: discrepancy tag and the multi-select reasons, a quantity under each */}
      {short > 0 && (
        <>
          <DiscrepancyTag diff={-short} unit="Bednets" />
          <ReasonBreakdown
            shortfall={short}
            unit="Bednets"
            value={rest}
            onChange={setRest}
            labelStyle={f(15, 500)}
            options={REST_REASONS}
            label="Reason for missing stock"
            required
          />
        </>
      )}

      <Field label="Comments" required={short > 0}>
        <textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} className={`${fieldCls} resize-none`} style={fieldSt} />
      </Field>
      <div className="grid grid-cols-2 gap-[16px]">
        <button type="button" onClick={onClose} className="py-[10px] border bg-white" style={{ ...f(18, 500, C.orange), borderColor: C.orange }}>
          Cancel
        </button>
        <button type="button" disabled={!ok} onClick={onConfirm} className="py-[10px] disabled:opacity-50 disabled:cursor-not-allowed" style={{ ...f(18, 500, "#FFFFFF"), background: C.orange }}>
          Confirm Accept
        </button>
      </div>
    </Modal>
  );
}

function RejectTransfer({ p, onClose, onConfirm }: { p: Pending; onClose: () => void; onConfirm: () => void }) {
  const [comments, setComments] = useState("");
  return (
    <Modal title="Reject Transfer" onClose={onClose} width={460}>
      <p style={f(15)}>
        All {p.qty} Bednets go back to {p.by}. Nothing is added to your stock.
      </p>
      <Field label="Comments" required>
        <textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} className={`${fieldCls} resize-none`} style={fieldSt} />
      </Field>
      <div className="grid grid-cols-2 gap-[16px]">
        <button type="button" onClick={onClose} className="py-[10px] border bg-white" style={{ ...f(18, 500, C.orange), borderColor: C.orange }}>
          Cancel
        </button>
        <button type="button" disabled={!comments.trim()} onClick={onConfirm} className="py-[10px] disabled:opacity-50 disabled:cursor-not-allowed" style={{ ...f(18, 500, "#FFFFFF"), background: C.orange }}>
          Confirm Reject
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- page

const TH = ({ children }: { children: ReactNode }) => (
  <th className="text-left px-[8px] py-[10px]" style={f(13, 700)}>
    {children}
  </th>
);
const TD = ({ children }: { children: ReactNode }) => (
  <td className="px-[8px] py-[10px] align-top" style={f(14)}>
    {children}
  </td>
);
const Lnk = ({ children, underline }: { children: ReactNode; underline?: boolean }) => (
  <span style={{ ...f(14, 400, C.link), textDecoration: underline ? "underline" : undefined }}>{children}</span>
);

function SummaryCard({ title, stats }: { title: ReactNode; stats: [string, string][] }) {
  return (
    <div className="flex bg-white border" style={{ borderColor: C.cardBorder }}>
      <div className="w-[230px] shrink-0 flex items-center justify-center text-center bg-[#FAFAFA] px-[16px] py-[14px]" style={f(24, 700, C.text)}>
        {title}
      </div>
      <div className="flex-1 flex items-center justify-around px-[16px] py-[14px] gap-[16px]">
        {stats.map(([k, v]) => (
          <div key={k} className="flex flex-col items-center gap-[2px] text-center">
            <span style={f(13, 400, C.grey)}>{k}</span>
            <span style={f(22, 700)}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WebView() {
  const [tab, setTab] = useState<"summary" | "stock" | "pending">("summary");
  const [txns, setTxns] = useState(INITIAL_TXNS);
  const [pending, setPending] = useState(INITIAL_PENDING);
  const [filter, setFilter] = useState<"All" | Type>("All");
  const [shipping, setShipping] = useState(false);
  const [accepting, setAccepting] = useState<Pending | null>(null);
  const [rejecting, setRejecting] = useState<Pending | null>(null);
  const [toast, setToast] = useState("");

  const done = (trn: string, msg: string) => {
    setPending((p) => p.filter((x) => x.trn !== trn));
    setAccepting(null);
    setRejecting(null);
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };
  const shown = txns.filter((t) => filter === "All" || t.type === filter);
  const ift = txns.filter((t) => t.type === "Inter-Facility Transfer").length;

  return (
    <div className="min-h-full w-full flex flex-col" style={{ background: C.page }}>
      {/* Top bar */}
      <header className="h-[56px] shrink-0 bg-white border-b border-[#D6D5D4] flex items-center justify-between px-[28px]">
        <span style={f(20, 700)}>HCM</span>
        <div className="flex items-center gap-[28px]">
          <span className="flex items-center gap-[6px]" style={f(15)}>
            Kano <ChevronDown className="size-[16px]" />
          </span>
          <span className="flex items-center gap-[6px]" style={f(15)}>
            English <ChevronDown className="size-[16px]" />
          </span>
          <span className="size-[32px] rounded-full flex items-center justify-center" style={{ ...f(15, 500, "#FFFFFF"), background: C.navy }}>
            A
          </span>
          <span style={{ ...f(15, 700, C.grey), letterSpacing: "0.15em" }}>DIGIT</span>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Side bar */}
        <nav aria-label="Main" className="w-[52px] shrink-0 flex flex-col items-center gap-[24px] py-[20px]" style={{ background: C.side }}>
          {[Search, Home, MessageSquare, FileText, ClipboardList, SquareStack, Circle].map((I, i) => (
            <I key={i} className="size-[18px] text-white" aria-hidden="true" />
          ))}
        </nav>

        <main className="flex-1 min-w-0 px-[24px] py-[16px] flex flex-col gap-[14px]">
          <span style={f(13, 400, C.grey)}>
            Home / <span style={{ color: C.text }}>Commodity Management</span>
          </span>
          <div className="flex items-center justify-between gap-[16px] flex-wrap">
            <h1 style={f(36, 700, C.text, condensed)}>
              Commodity Management Module <span style={f(18, 700, C.text, condensed)}>(Kano)</span>
            </h1>
            <div className="flex gap-[16px]">
              <OutlineBtn>
                <Upload className="size-[16px]" /> Bulk Stock Upload
              </OutlineBtn>
              <OutlineBtn onClick={() => setShipping(true)}>
                <Plus className="size-[16px]" /> New Shipment
              </OutlineBtn>
            </div>
          </div>

          {/* Tabs */}
          <div role="tablist" className="bg-white flex gap-[32px] px-[20px]">
            {(
              [
                ["summary", "Transaction Summary"],
                ["stock", "Stock Summary"],
                ["pending", "Pending Transactions"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className="py-[12px] border-b-[3px]"
                style={{ ...f(17, 400, tab === k ? C.orange : C.grey), borderColor: tab === k ? C.orange : "transparent" }}
              >
                {l}
              </button>
            ))}
          </div>

          <SummaryCard
            title={
              <span className="flex items-center gap-[8px]">
                <RotateCw className="size-[20px]" /> Data Sync
              </span>
            }
            stats={[
              ["Total warehouse managers", "44"],
              ["Total WH managers synced atleast once", "39"],
              ["Sync rate", "89%"],
            ]}
          />

          {tab === "summary" && (
            <>
              <SummaryCard
                title="Transaction Summary"
                stats={[
                  ["Total Transactions", "1,283"],
                  ["Total Completed", "974"],
                  ["Total Pending", "294"],
                  ["Total Returned", "15"],
                  ["Total Inter-Facility Transfers", String(31 + ift)],
                ]}
              />
              <section className="bg-white p-[18px] flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[12px] flex-wrap">
                  <h2 style={f(22, 700)}>Transaction List</h2>
                  <div className="flex items-center gap-[8px]">
                    <label className="relative">
                      <span className="sr-only">Transaction Type</span>
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as typeof filter)}
                        className="appearance-none border px-[12px] py-[7px] pr-[32px] bg-white outline-none"
                        style={{ ...f(15), borderColor: C.grey }}
                      >
                        <option value="All">Transaction Type: All</option>
                        <option value="Logistics">Transaction Type: Logistics</option>
                        <option value="Reverse - Logistics">Transaction Type: Reverse - Logistics</option>
                        <option value="Inter-Facility Transfer">Transaction Type: Inter-Facility Transfer</option>
                      </select>
                      <ChevronDown className="absolute right-[8px] top-1/2 -translate-y-1/2 size-[16px] pointer-events-none" aria-hidden="true" />
                    </label>
                    <label className="relative">
                      <span className="sr-only">Search</span>
                      <input placeholder="Search" className="border px-[12px] py-[7px] pr-[36px] w-[220px] outline-none" style={{ ...f(15), borderColor: C.grey }} />
                      <Search className="absolute right-[10px] top-1/2 -translate-y-1/2 size-[18px]" aria-hidden="true" />
                    </label>
                  </div>
                </div>
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TH>TRN</TH>
                      <TH>Creation Date</TH>
                      <TH>SENT FROM</TH>
                      <TH>SENT TO</TH>
                      <TH>CREATED BY</TH>
                      <TH>STATUS</TH>
                      <TH>COMMODITY</TH>
                      <TH>QUANTITY</TH>
                      <TH>Transaction Type</TH>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((t, i) => (
                      <tr key={t.trn} style={{ background: t.type === "Inter-Facility Transfer" ? C.rowHi : i % 2 ? "#FFFFFF" : C.rowAlt }}>
                        <TD>{t.trn}</TD>
                        <TD>{t.date}</TD>
                        <TD>
                          <Lnk>{t.from}</Lnk>
                        </TD>
                        <TD>
                          <Lnk underline>{t.to}</Lnk>
                        </TD>
                        <TD>{t.by}</TD>
                        <TD>{t.status}</TD>
                        <TD>Bednets</TD>
                        <TD>{t.qty.toLocaleString()}</TD>
                        <TD>
                          <TypeCell type={t.type} />
                        </TD>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center justify-between" style={f(13, 400, C.grey)}>
                  <span className="flex gap-[16px]">
                    <span className="flex items-center gap-[4px]">
                      <Share2 className="size-[14px]" /> Share
                    </span>
                    <span className="flex items-center gap-[4px]">
                      <Download className="size-[14px]" /> Download
                    </span>
                  </span>
                  <span>
                    Rows 10 ▾ &nbsp; 1 - {shown.length} of {shown.length}
                  </span>
                </div>
              </section>
            </>
          )}

          {tab === "stock" && (
            <section className="bg-white p-[18px]" style={f(15, 400, C.grey)}>
              Stock Summary stays as today; nothing changes here for Inter-Facility Transfer.
            </section>
          )}

          {tab === "pending" && (
            <section className="bg-white p-[18px] flex flex-col gap-[10px]">
              <div className="flex items-center justify-between">
                <h2 style={f(22, 700)}>Pending Returns</h2>
                <label className="relative">
                  <span className="sr-only">Search</span>
                  <input placeholder="Search" className="border px-[12px] py-[7px] pr-[36px] w-[220px] outline-none" style={{ ...f(15), borderColor: C.grey }} />
                  <Search className="absolute right-[10px] top-1/2 -translate-y-1/2 size-[18px]" aria-hidden="true" />
                </label>
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <TH>TRN</TH>
                    <TH>Creation Date</TH>
                    <TH>RETURNED BY</TH>
                    <TH>RETURN TO</TH>
                    <TH>CREATED BY</TH>
                    <TH>COMMODITY</TH>
                    <TH>QUANTITY</TH>
                    <TH>TYPE</TH>
                    <TH>ACTION</TH>
                  </tr>
                </thead>
                <tbody>
                  {pending.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-[8px] py-[14px]" style={f(14, 400, C.grey)}>
                        No pending transactions.
                      </td>
                    </tr>
                  )}
                  {pending.map((p) => (
                    <tr key={p.trn} style={{ background: p.type === "Inter-Facility Transfer" ? C.rowHi : "#FFFFFF" }}>
                      <TD>{p.trn}</TD>
                      <TD>{p.date}</TD>
                      <TD>
                        <Lnk>{p.by}</Lnk>
                      </TD>
                      <TD>
                        <Lnk underline>{p.to}</Lnk>
                      </TD>
                      <TD>{p.createdBy}</TD>
                      <TD>Bednets</TD>
                      <TD>{p.qty}</TD>
                      <TD>
                        <TypeCell type={p.type} />
                      </TD>
                      <TD>
                        <span className="flex gap-[8px]">
                          <button type="button" onClick={() => setAccepting(p)} className="px-[14px] py-[5px]" style={{ ...f(14, 500, "#FFFFFF"), background: C.orange }}>
                            Accept
                          </button>
                          <button type="button" onClick={() => setRejecting(p)} className="px-[14px] py-[5px] border bg-white" style={{ ...f(14, 500, C.orange), borderColor: C.orange }}>
                            Reject
                          </button>
                        </span>
                      </TD>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </main>
      </div>

      {shipping && (
        <ShipCommodity
          onClose={() => setShipping(false)}
          onShip={(t) => {
            setTxns((x) => [t, ...x]);
            setShipping(false);
            setTab("summary");
            setToast(`${t.qty} Bednets shipped to ${t.to}.`);
            setTimeout(() => setToast(""), 3000);
          }}
        />
      )}
      {accepting && <AcceptTransfer p={accepting} onClose={() => setAccepting(null)} onConfirm={() => done(accepting.trn, `Transfer ${accepting.trn} accepted.`)} />}
      {rejecting && <RejectTransfer p={rejecting} onClose={() => setRejecting(null)} onConfirm={() => done(rejecting.trn, `Transfer ${rejecting.trn} rejected.`)} />}
      {toast && (
        <div role="status" className="fixed bottom-[24px] left-1/2 -translate-x-1/2 z-40 px-[16px] py-[10px] rounded-[4px]" style={{ ...f(15, 500, "#FFFFFF"), background: "#00703C" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
