import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { api } from "../api";

export default function Replay() {
  const [rows, setRows] = useState([]);
  const [i, setI] = useState(48);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/models/forecast_vs_actual")
      .then((res) => setRows(res.data.rows
        .filter((r) => r.split === "validation" && r.h === 1)
        .sort((a, b) => a.id_time - b.id_time)))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setI((x) => Math.min(x + 1, rows.length - 1)), 700);
    return () => clearInterval(timer);
  }, [playing, rows.length]);

  if (error) return <p>Could not load the forecasts: {error}</p>;
  if (rows.length === 0) return <p>Loading...</p>;

  const next = rows[i];
  const last = rows[i - 1];
  const past = rows.slice(48, i);
  const close = past.filter((r) => Math.abs(r.actual - r.forecast) <= 0.2 * r.actual).length;
  const gb = (v) => (v / 1e9).toFixed(1) + " GB";
  const data = rows.slice(i - 48, i + 1).map((r) => ({
    time: r.timestamp_utc.slice(5, 16),
    Actual: r === next ? null : r.actual / 1e9,
    Forecast: r.forecast / 1e9,
  }));
  const cards = [
    ["Model says next hour", gb(next.forecast), next.timestamp_utc.slice(0, 16) + " UTC"],
    ["Last hour, actual", gb(last.actual), "forecast was " + gb(last.forecast)],
    ["Within 20% of actual", past.length ? close + " of " + past.length : "Press play", "hours replayed so far"],
  ];

  return (
    <section>
      <h2 className="text-xl font-semibold">Live replay</h2>
      <p>Past validation data replayed hour by hour. This is not live network traffic.</p>
      <div className="mt-4 flex gap-2">
        <button className="rounded-lg border px-4 py-1" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
        <button className="rounded-lg border px-4 py-1" onClick={() => { setPlaying(false); setI(48); }}>Restart</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {cards.map(([label, value, note]) => (
          <div key={label} className="rounded-xl border p-3">
            <div className="text-sm">{label}</div>
            <div className="text-2xl font-semibold">{value}</div>
            <div className="text-xs">{note}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 h-96">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="time" stroke="#9ca3af" interval={11} />
            <YAxis stroke="#9ca3af" unit=" GB" width={80} />
            <Line dataKey="Actual" stroke="#38bdf8" strokeWidth={3} dot={false} isAnimationActive={false} />
            <Line dataKey="Forecast" stroke="#f59e0b" strokeWidth={3} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm">Blue: actual traffic. Orange: XGBoost forecast made 1 hour earlier.</p>
    </section>
  );
}
