import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const COLORS = ["#38bdf8", "#a78bfa", "#f59e0b", "#34d399", "#f472b6"];

export default function CapacityPeakShare() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/capacity/peak_share_by_split")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load peak share by split: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const chartData = rows.map((r) => ({
    split: r.split,
    "Peak hours (% of valid-target hours)": r.peak_share_pct,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Share of peak hours by split
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        A peak hour is an hour above the training 95th percentile. The chart
        shows what share of each split's valid-target hours were peak hours.
      </p>

      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="split" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" unit="%" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
            />
            <Bar dataKey="Peak hours (% of valid-target hours)">
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Split</th>
              <th className="py-2 pr-4">Valid-target hours</th>
              <th className="py-2 pr-4">Peak hours</th>
              <th className="py-2 pr-4">Peak share %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.split}</td>
                <td className="py-2 pr-4">{r.n_valid}</td>
                <td className="py-2 pr-4">{r.n_peak}</td>
                <td className="py-2 pr-4">{r.peak_share_pct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        The training share is close to 5% because the threshold is the training
        95th percentile. Peak hours were much more common in the test split than
        in training or validation. These counts use valid-target hours, so they
        differ from the evaluated-target counts (n) in the fixed-margin and
        peak-detection tables above. The test split is no longer a clean
        holdout, and why test traffic had more peak hours was not tested.
      </p>
    </section>
  );
}