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

// Pre-set rule from notebook 11, Step 11.5: adaptive test coverage >= 90% at all three horizons.
const RULE_THRESHOLD = 90;

const METRICS = [
  { label: "Coverage (%)", fixed: "cov_fixed", adaptive: "cov_adaptive" },
  { label: "Peak-hour coverage (%)", fixed: "peak_cov_fixed", adaptive: "peak_cov_adaptive" },
  { label: "Median capacity / actual", fixed: "med_ratio_fixed", adaptive: "med_ratio_adaptive" },
];

export default function CapacityAdaptive() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [split, setSplit] = useState("validation");
  const [mi, setMi] = useState(0);

  useEffect(() => {
    api
      .get("/capacity/adaptive_margin_summary")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load adaptive margin summary: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const splits = [...new Set(rows.map((r) => r.split))];
  const splitRows = rows
    .filter((r) => r.split === split)
    .sort((a, b) => a.h - b.h);
  const testRows = rows.filter((r) => r.split === "test").sort((a, b) => a.h - b.h);
  const ruleMet =
    testRows.length > 0 && testRows.every((r) => r.cov_adaptive >= RULE_THRESHOLD);
  const failedHorizons = testRows
    .filter((r) => r.cov_adaptive < RULE_THRESHOLD)
    .map((r) => "h=" + r.h)
    .join(", ");
  const metric = METRICS[mi];

  const chartData = splitRows.map((r) => ({
    horizon: `h=${r.h}`,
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
        Adaptive safety margin (exploratory)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        The multiplier is recomputed at the start of every 720-hour chunk as the
        95th percentile of actual / forecast over the preceding 720 hours
        (univariate XGBoost, P0). Fixed margin shown for comparison.
      </p>

      <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
        Pre-set rule (notebook 11): adaptive test coverage of at least {RULE_THRESHOLD}% at
        all three horizons.{" "}
        {ruleMet
          ? "The rule was met."
          : `The rule FAILED: test coverage stayed below ${RULE_THRESHOLD}% at ${failedHorizons}.`}{" "}
        Peak-hour coverage is still well below that level. No margin policy is
        adopted. Test rows are exploratory because the test split is no longer a
        clean holdout.
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {splits.map((s) => (
          <button key={s} className={btn(split === s)} onClick={() => setSplit(s)}>
            {s === "test" ? "Test (exploratory)" : "Validation"}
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
            <XAxis dataKey="horizon" stroke="#9ca3af" />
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
              <th className="py-2 pr-4">n</th>
              <th className="py-2 pr-4">Peak hours (n)</th>
              <th className="py-2 pr-4">Coverage fixed %</th>
              <th className="py-2 pr-4">Coverage adaptive %</th>
              <th className="py-2 pr-4">Peak cov. fixed %</th>
              <th className="py-2 pr-4">Peak cov. adaptive %</th>
              <th className="py-2 pr-4">Ratio fixed</th>
              <th className="py-2 pr-4">Ratio adaptive</th>
            </tr>
          </thead>
          <tbody>
            {splitRows.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.split}</td>
                <td className="py-2 pr-4">{r.h}</td>
                <td className="py-2 pr-4">{r.n}</td>
                <td className="py-2 pr-4">{r.n_peak}</td>
                <td className="py-2 pr-4">{r.cov_fixed}</td>
                <td className="py-2 pr-4">{r.cov_adaptive}</td>
                <td className="py-2 pr-4">{r.peak_cov_fixed}</td>
                <td className="py-2 pr-4">{r.peak_cov_adaptive}</td>
                <td className="py-2 pr-4">{r.med_ratio_fixed}</td>
                <td className="py-2 pr-4">{r.med_ratio_adaptive}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Ratio is the median of capacity forecast divided by actual traffic. On
        test, the adaptive margin raises coverage and peak-hour coverage but also
        raises this ratio, so the improvement is paid for with extra capacity. On
        validation it is not better than the fixed margin. The first validation
        chunk is excluded for both variants because its preceding 720-hour window
        lies in the training split, which is why validation n here (2840) is
        smaller than in the fixed-margin section (3560). If a window holds fewer
        than 200 targets, the fixed multiplier is used. At chunk level the
        adaptive margin appears to react with a delay; this is an interpretation
        and was not tested separately.
      </p>
    </section>
  );
}