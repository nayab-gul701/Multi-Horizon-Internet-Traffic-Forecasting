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

const day = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function AnalysisSummary() {
  const [sum, setSum] = useState(null);
  const [trainHours, setTrainHours] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/analysis/json/analysis_summary"),
      api.get("/preprocessing/split_summary"),
    ])
      .then(([a, s]) => {
        setSum(a.data.data);
        const t = s.data.rows.find((r) => r.split === "train");
        setTrainHours(t ? t.hours : null);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the analysis summary: {error}
      </div>
    );
  }
  if (!sum) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const stl = [...sum.stl].sort((a, b) => a.period_hours - b.period_hours);
  const best = stl.reduce((a, b) => (b.seasonal_strength > a.seasonal_strength ? b : a));
  const check =
    trainHours === null
      ? ""
      : trainHours === sum.train_hours
      ? `The analysis used ${sum.train_hours.toLocaleString("en-US")} hours, which equals the training split in the preprocessing files.`
      : `The analysis used ${sum.train_hours.toLocaleString("en-US")} hours, which does NOT equal the ${trainHours.toLocaleString("en-US")} training hours in the preprocessing files.`;

  const chartData = stl.map((r) => ({
    period: "Period " + r.period_hours + " h",
    "Seasonal strength": r.seasonal_strength,
    "Trend strength": r.trend_strength,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Time series analysis: training period and STL decomposition
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        {sum.institution}, target {sum.target}. {check}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Training hours" value={sum.train_hours.toLocaleString("en-US")} />
        <Card label="Train start (UTC)" value={day(sum.train_start)} />
        <Card label="Train end (UTC)" value={day(sum.train_end)} />
        <Card
          label="Stronger seasonality"
          value={best.period_hours + " h"}
          sub={"seasonal strength " + best.seasonal_strength.toFixed(4)}
        />
      </div>

      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="period" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, 1]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(4) : v)}
            />
            <Legend />
            <Bar dataKey="Seasonal strength" fill="#a78bfa" />
            <Bar dataKey="Trend strength" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Seasonal period (h)</th>
              <th className="py-2 pr-4">Seasonal strength</th>
              <th className="py-2 pr-4">Trend strength</th>
              <th className="py-2 pr-4">Remainder std (log10)</th>
            </tr>
          </thead>
          <tbody>
            {stl.map((r) => (
              <tr key={r.period_hours} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.period_hours}</td>
                <td className="py-2 pr-4">{r.seasonal_strength.toFixed(4)}</td>
                <td className="py-2 pr-4">{r.trend_strength.toFixed(4)}</td>
                <td className="py-2 pr-4">{r.remainder_std.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        STL splits the log10 series into trend, seasonal and remainder parts, once
        with a 24 hour period and once with a 168 hour period. Strength values
        lie between 0 and 1 and a higher value means that component is stronger;
        the exact formula is in the analysis notebook and is not shown here. The
        24 hour period has the higher seasonal strength, which is why it is used
        as the seasonal period for the models. The two periods are not combined in
        one decomposition, so the weekly pattern is handled with calendar
        features in the forecasting models. Remainder std is in log10 units. The
        whole analysis uses the training split only. This is descriptive and does
        not say how well any model forecasts.
      </p>
    </section>
  );
}