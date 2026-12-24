import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const WEEK = 168;
const stamp = (id, first) =>
  new Date(first.ms + (id - first.id) * 3600000).toISOString().slice(0, 16).replace("T", " ");
const day = (id, first) => stamp(id, first).slice(0, 10);
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const tooltipStyle = { background: "#0b1020", border: "1px solid #ffffff20" };

export default function ForecastActual() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [split, setSplit] = useState("validation");
  const [h, setH] = useState(1);
  const [week, setWeek] = useState(0);

  useEffect(() => {
    api.get("/models/forecast_vs_actual")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-amber-200">Could not load the forecasts: {error}</p>;
  if (rows.length === 0) return <p className="text-gray-400">Loading...</p>;

  // Weeks are fixed by the split, so switching horizon keeps the same dates.
  const inSplit = rows.filter((r) => r.split === split);
  const start = Math.min(...inSplit.map((r) => r.id_time));
  const end = Math.max(...inSplit.map((r) => r.id_time));
  const weeks = Math.ceil((end - start + 1) / WEEK);
  const from = start + week * WEEK;
  const ref = inSplit.find((r) => r.id_time === start);
  const first = { id: start, ms: Date.parse(ref.timestamp_utc.replace(" ", "T")) };
  const byId = new Map(inSplit.filter((r) => r.h === h).map((r) => [r.id_time, r]));

  // Hours without a target stay empty, so the lines do not bridge gaps.
  const data = [];
  for (let id = from; id < from + WEEK && id <= end; id++) {
    const r = byId.get(id);
    const actual = r ? r.actual / 1e9 : null;
    const forecast = r ? r.forecast / 1e9 : null;
    data.push({
      time: stamp(id, first),
      Actual: actual,
      Forecast: forecast,
      Error: r ? actual - forecast : null,
    });
  }

  const valid = data.filter((d) => d.Actual !== null);
  const shown = valid.length;
  const mae = shown ? mean(valid.map((d) => Math.abs(d.Error))) : null;
  const bias = shown ? mean(valid.map((d) => d.Error)) : null;
  const worst = shown
    ? valid.reduce((a, b) => (Math.abs(b.Error) > Math.abs(a.Error) ? b : a))
    : null;

  const cards = [
    ["Average error (MAE)", shown ? mae.toFixed(1) + " GB" : "n/a", "Mean size of the miss this week"],
    ["Average direction", shown ? (bias > 0 ? "+" : "") + bias.toFixed(1) + " GB" : "n/a",
      !shown ? "" : bias > 0 ? "Forecast was low on average" : "Forecast was high on average"],
    ["Largest miss", shown ? Math.abs(worst.Error).toFixed(1) + " GB" : "n/a",
      shown ? worst.time + " UTC" : ""],
  ];

  const btn = (on) => "rounded-lg border px-3 py-1 text-sm disabled:opacity-40 " +
    (on ? "border-violet-400 bg-violet-400/20 text-violet-300" : "border-white/10 bg-white/5 text-gray-300");

  const xAxis = (
    <XAxis dataKey="time" stroke="#9ca3af" interval={23} tickFormatter={(t) => t.slice(0, 10)} />
  );

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="text-xl font-semibold text-violet-400">Forecast vs actual: XGBoost (univariate)</h2>
      <p className="mt-1 text-sm text-gray-400">
        One week at a time, UTC. Each point is the forecast made {h} hour(s) before that hour.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {["validation", "test"].map((s) => (
          <button key={s} className={btn(split === s)} onClick={() => { setSplit(s); setWeek(0); }}>
            {s === "test" ? "Test (exploratory)" : "Validation"}
          </button>
        ))}
        {[1, 6, 24].map((x) => (
          <button key={x} className={btn(h === x)} onClick={() => setH(x)}>h={x}</button>
        ))}
        <button className={btn(false)} disabled={week === 0} onClick={() => setWeek(week - 1)}>Previous week</button>
        <button className={btn(false)} disabled={week >= weeks - 1} onClick={() => setWeek(week + 1)}>Next week</button>
        <span className="text-sm text-gray-400">
          Week {week + 1} of {weeks}: {day(from, first)}, {shown} hours with a target
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {cards.map(([label, value, note]) => (
          <div key={label} className="rounded-xl border border-white/10 p-3">
            <div className="text-sm text-gray-400">{label}</div>
            <div className="text-2xl font-semibold text-gray-100">{value}</div>
            <div className="text-xs text-gray-500">{note}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} syncId="week">
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            {xAxis}
            <YAxis stroke="#9ca3af" unit=" GB" width={70} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => v.toFixed(1) + " GB"} />
            <Legend />
            <Line dataKey="Actual" stroke="#38bdf8" dot={false} strokeWidth={2} />
            <Line dataKey="Forecast" stroke="#f59e0b" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-gray-200">Error by hour (actual minus forecast)</h3>
      <p className="text-xs text-gray-500">
        Above zero: the forecast was too low. Below zero: it was too high.
      </p>
      <div className="mt-2 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} syncId="week">
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            {xAxis}
            <YAxis stroke="#9ca3af" unit=" GB" width={70} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => v.toFixed(1) + " GB"} />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <Bar dataKey="Error" fill="#a78bfa" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Predictions come from the saved models trained on the training split; nothing is refitted.
        The test split is no longer a clean holdout. The cards describe only the week shown:
        use the Model Comparison page for overall accuracy. GB means 10^9 bytes.
      </p>
    </section>
  );
}