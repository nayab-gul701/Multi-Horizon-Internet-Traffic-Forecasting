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

const COLORS = ["#a78bfa", "#38bdf8", "#f59e0b", "#34d399", "#f472b6"];

const METRICS = [
  { key: "recall_pct", label: "Recall (%)" },
  { key: "precision_pct", label: "Precision (%)" },
  { key: "bias_peak_pct", label: "Peak bias (%)" },
];

export default function CapacityBenchmark() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [split, setSplit] = useState("validation");
  const [metric, setMetric] = useState("recall_pct");

  useEffect(() => {
    api
      .get("/capacity/peak_accuracy_models_comparison")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200">
        Could not load peak accuracy comparison: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400">Loading...</p>;
  }

  const splits = [...new Set(rows.map((r) => r.split))];
  const models = [...new Set(rows.map((r) => r.model))];
  const horizons = [...new Set(rows.map((r) => r.h))].sort((a, b) => a - b);
  const splitRows = rows.filter((r) => r.split === split);

  const chartData = horizons.map((h) => {
    const point = { horizon: `h=${h}` };
    models.forEach((m) => {
      const row = splitRows.find((r) => r.h === h && r.model === m);
      point[m] = row ? row[metric] : null;
    });
    return point;
  });

  const btn = (active) =>
    "rounded-lg px-3 py-1 text-sm border " +
    (active
      ? "border-violet-400 bg-violet-400/20 text-violet-300"
      : "border-white/10 bg-white/5 text-gray-300 hover:bg-white/10");

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Peak detection: model comparison
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        XGBoost P0 against Naive and Seasonal Naive 24, per horizon.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {splits.map((s) => (
          <button key={s} className={btn(split === s)} onClick={() => setSplit(s)}>
            {s === "test" ? "Test (exploratory)" : "Validation"}
          </button>
        ))}
        <span className="mx-2 text-gray-600">|</span>
        {METRICS.map((m) => (
          <button
            key={m.key}
            className={btn(metric === m.key)}
            onClick={() => setMetric(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="horizon" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[(m) => Math.min(0, Math.floor(m / 10) * 10), (m) => Math.max(0, Math.ceil(m / 10) * 10)]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
            />
            <Legend />
            {models.map((m, i) => (
              <Bar key={m} dataKey={m} fill={COLORS[i % COLORS.length]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">h</th>
              <th className="py-2 pr-4">Model</th>
              <th className="py-2 pr-4">Recall %</th>
              <th className="py-2 pr-4">Precision %</th>
              <th className="py-2 pr-4">Peak bias %</th>
            </tr>
          </thead>
          <tbody>
            {splitRows.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.h}</td>
                <td className="py-2 pr-4">{r.model}</td>
                <td className="py-2 pr-4">{r.recall_pct}</td>
                <td className="py-2 pr-4">{r.precision_pct}</td>
                <td className="py-2 pr-4">{r.bias_peak_pct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Test rows are exploratory: the test split is no longer a clean holdout.
        In every row the peak bias is negative (peaks are under-forecast).
        XGBoost P0 has the highest precision in all six split/horizon cells but
        not the highest recall in any of them; at h=6 and h=24 its recall is
        far lower than Naive and Seasonal Naive. The explanation (squared-error
        shrinkage of peaks) is an untested hypothesis. Naive and Seasonal Naive
        give the same values at h=24 by construction of the benchmarks.
      </p>
    </section>
  );
}
