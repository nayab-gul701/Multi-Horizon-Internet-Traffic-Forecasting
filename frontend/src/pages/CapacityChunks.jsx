import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const METRICS = [
  { label: "Coverage (%)", fixed: "cov_fixed", adaptive: "cov_adaptive" },
  { label: "Multiplier m", fixed: "m_fixed", adaptive: "m_adaptive" },
];

export default function CapacityChunks() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [split, setSplit] = useState("test");
  const [h, setH] = useState(1);
  const [mi, setMi] = useState(0);

  useEffect(() => {
    api
      .get("/capacity/adaptive_margin_by_chunk")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load chunk-level adaptive margin: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const splits = [...new Set(rows.map((r) => r.split))];
  const horizons = [...new Set(rows.map((r) => r.h))].sort((a, b) => a - b);
  const nFallback = rows.filter((r) => r.fallback).length;
  const metric = METRICS[mi];

  const chunkRows = rows
    .filter((r) => r.split === split && r.h === h)
    .sort((a, b) => a.k - b.k);

  const chartData = chunkRows.map((r) => ({
    chunk: `chunk ${r.k}`,
    "Fixed margin": r[metric.fixed],
    "Adaptive margin": r[metric.adaptive],
  }));

  const btn = (active) =>
    "rounded-lg px-3 py-1 text-sm border " +
    (active
      ? "border-violet-400 bg-violet-400/20 text-violet-300"
      : "border-white/10 bg-white/5 text-gray-300 hover:bg-white/10");

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Adaptive margin by 720-hour chunk (exploratory)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Coverage and multiplier per chunk. Validation chunk 0 is excluded
        because its preceding window lies in the training split.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {splits.map((s) => (
          <button key={s} className={btn(split === s)} onClick={() => setSplit(s)}>
            {s === "test" ? "Test (exploratory)" : "Validation"}
          </button>
        ))}
        <span className="mx-2 text-gray-600">|</span>
        {horizons.map((x) => (
          <button key={x} className={btn(h === x)} onClick={() => setH(x)}>
            h={x}
          </button>
        ))}
        <span className="mx-2 text-gray-600">|</span>
        {METRICS.map((m, i) => (
          <button key={m.label} className={btn(mi === i)} onClick={() => setMi(i)}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="chunk" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
            />
            <Legend />
            <Bar dataKey="Fixed margin" fill="#38bdf8" />
            <Bar dataKey="Adaptive margin" fill="#f59e0b" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Split</th>
              <th className="py-2 pr-4">h</th>
              <th className="py-2 pr-4">Chunk k</th>
              <th className="py-2 pr-4">n</th>
              <th className="py-2 pr-4">Window n</th>
              <th className="py-2 pr-4">Fallback</th>
              <th className="py-2 pr-4">m fixed</th>
              <th className="py-2 pr-4">m adaptive</th>
              <th className="py-2 pr-4">Coverage fixed %</th>
              <th className="py-2 pr-4">Coverage adaptive %</th>
            </tr>
          </thead>
          <tbody>
            {chunkRows.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.split}</td>
                <td className="py-2 pr-4">{r.h}</td>
                <td className="py-2 pr-4">{r.k}</td>
                <td className="py-2 pr-4">{r.n}</td>
                <td className="py-2 pr-4">{r.n_window}</td>
                <td className="py-2 pr-4">{r.fallback ? "Yes" : "No"}</td>
                <td className="py-2 pr-4">{r.m_fixed}</td>
                <td className="py-2 pr-4">{r.m_adaptive}</td>
                <td className="py-2 pr-4">{r.cov_fixed}</td>
                <td className="py-2 pr-4">{r.cov_adaptive}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Window n is the number of evaluated targets in the preceding 720 hours.
        If it were below 200, the fixed multiplier would be used instead
        (fallback). The fallback was used in {nFallback} of {rows.length} chunks.
        In the test split the adaptive coverage is low in the first chunk,
        the adaptive multiplier is much larger than the fixed one in the
        following chunks, and in the last chunk it is smaller than the fixed one
        and covers less. The notebook reads this as a delayed reaction to
        changing volatility; this interpretation was not tested separately.
        Chunk n is below 720 in several chunks; this file does not say why.
      </p>
    </section>
  );
}