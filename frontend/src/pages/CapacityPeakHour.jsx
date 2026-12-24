import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const label = (h) => String(h).padStart(2, "0") + ":00";

export default function CapacityPeakHour() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/capacity/peak_timing_train_by_hour")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load peak timing by hour: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => a.hour - b.hour);
  const total = sorted.reduce((s, r) => s + r.n_peak, 0);
  const top = sorted.reduce((a, b) => (b.rate_pct > a.rate_pct ? b : a));

  const chartData = sorted.map((r) => ({
    hour: label(r.hour),
    "Peak rate (%)": r.rate_pct,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        When do peak hours occur? Training split, by hour (UTC)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Share of training valid-target hours in each UTC hour of the day that were
        peak hours. {total} peak hours in total. The highest rate is at{" "}
        {label(top.hour)} UTC ({top.rate_pct}%).
      </p>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="hour" stroke="#9ca3af" interval={1} />
            <YAxis stroke="#9ca3af" unit="%" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
            />
            <Bar dataKey="Peak rate (%)" fill="#a78bfa" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 max-h-80 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Hour (UTC)</th>
              <th className="py-2 pr-4">Peak hours</th>
              <th className="py-2 pr-4">Peak rate %</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.hour} className="border-t border-white/10">
                <td className="py-2 pr-4">{label(r.hour)}</td>
                <td className="py-2 pr-4">{r.n_peak}</td>
                <td className="py-2 pr-4">{r.rate_pct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Hours are UTC, taken from the timestamps; they are not local time and must
        not be compared with the local-hour profile in the EDA. Only the training
        split is shown. Whether this pattern is stable over the two training years
        was not examined.
      </p>
    </section>
  );
}