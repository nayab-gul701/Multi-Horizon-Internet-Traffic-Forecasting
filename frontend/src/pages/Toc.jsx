import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export default function Toc() {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    const scan = () => {
      const hs = [...document.querySelectorAll("main h2")];
      hs.forEach((h, i) => { if (!h.id) h.id = "sec-" + i; });
      setItems(hs.map((h) => ({ id: h.id, text: h.textContent })));
    };
    setItems([]);
    const timers = [400, 1200, 2500].map((t) => setTimeout(scan, t));
    return () => timers.forEach(clearTimeout);
  }, [pathname]);

  if (items.length < 3) return null;
  return (
    <nav className="toc">
      <b>On this page</b>
      {items.map((x) => (
        <a key={x.id} href={"#" + x.id}
          onClick={(e) => { e.preventDefault(); document.getElementById(x.id).scrollIntoView({ behavior: "smooth", block: "start" }); }}>
          {x.text}
        </a>
      ))}
    </nav>
  );
}
