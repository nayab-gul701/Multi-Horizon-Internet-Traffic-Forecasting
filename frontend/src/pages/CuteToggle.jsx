import { useEffect, useState } from "react";

export default function CuteToggle() {
  const [cute, setCute] = useState(() => {
    try { return localStorage.getItem("cute") === "1"; } catch { return false; }
  });

  useEffect(() => {
    document.body.classList.toggle("cute", cute);
    try { localStorage.setItem("cute", cute ? "1" : "0"); } catch { /* ignore */ }
  }, [cute]);

  return (
    <button className="cute-btn" onClick={() => setCute(!cute)}>
      {cute ? "\u{1F319} Dark mode" : "\u{1F380} Cute mode"}
    </button>
  );
}
