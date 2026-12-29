
  import { createRoot } from "react-dom/client";
  import App from "./app/prd/Root.tsx"; // choose APK view or Web view (Inter-Facility Transfer, from the PRD)
  import "./styles/index.css";

  createRoot(document.getElementById("root")!).render(<App />);
  