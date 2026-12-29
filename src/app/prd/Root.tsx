import { useEffect, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import PrdApp from "./PrdApp";
import WebView from "./WebView";

/** First screen: pick APK view (the mobile app) or Web view (Commodity Management Module). Kept in the URL hash. */
type Mode = "choose" | "apk" | "web";
const fromHash = (): Mode => (location.hash === "#apk" ? "apk" : location.hash === "#web" ? "web" : "choose");

export default function Root() {
  const [mode, setMode] = useState<Mode>(fromHash);
  useEffect(() => {
    const on = () => setMode(fromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const go = (m: Mode) => {
    location.hash = m === "choose" ? "" : m;
    setMode(m);
  };

  if (mode === "choose") {
    const Option = ({ m, icon, title, text }: { m: Mode; icon: React.ReactNode; title: string; text: string }) => (
      <button
        type="button"
        onClick={() => go(m)}
        className="bg-white w-[260px] p-[24px] flex flex-col items-center gap-[12px] text-center shadow-[0_1px_3px_rgba(0,0,0,0.16)] border-2 border-transparent hover:border-[#C84C0E] focus-visible:border-[#C84C0E] outline-none"
      >
        <span className="size-[56px] rounded-full bg-[#FBEEE8] flex items-center justify-center text-[#C84C0E]">{icon}</span>
        <span style={{ fontFamily: "Roboto, sans-serif", fontSize: 22, fontWeight: 700, color: "#0B0C0C" }}>{title}</span>
        <span style={{ fontFamily: "Roboto, sans-serif", fontSize: 14, color: "#505A5F" }}>{text}</span>
      </button>
    );
    return (
      <main className="size-full min-h-screen flex flex-col items-center justify-center gap-[28px] bg-[#EEEEEE] p-[24px]">
        <h1 style={{ fontFamily: "'Roboto Condensed', Roboto, sans-serif", fontSize: 34, fontWeight: 700, color: "#0B0C0C" }}>Inter-Facility Transfer</h1>
        <div className="flex flex-wrap justify-center gap-[24px]">
          <Option m="apk" icon={<Smartphone className="size-[28px]" />} title="APK view" text="Send and receive stock in the mobile app" />
          <Option m="web" icon={<Monitor className="size-[28px]" />} title="Web view" text="Ship, accept and track transfers in the Commodity Management Module" />
        </div>
      </main>
    );
  }

  return (
    <div className="relative size-full min-h-screen">
      {mode === "apk" ? <PrdApp /> : <WebView />}
      <button
        type="button"
        onClick={() => go("choose")}
        className={`fixed z-50 px-[14px] py-[6px] rounded-full bg-white border border-[#C84C0E] shadow-[0_2px_6px_rgba(0,0,0,0.2)] ${mode === "web" ? "top-[12px] left-1/2 -translate-x-1/2" : "bottom-[16px] left-[16px]"}`}
        style={{ fontFamily: "Roboto, sans-serif", fontSize: 14, fontWeight: 500, color: "#C84C0E" }}
      >
        Change view
      </button>
    </div>
  );
}
