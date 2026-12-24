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

// dow follows pandas day_of_week: 0 = Monday ... 6 = Sunday
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CapacityPeakDow() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/capacity/peak_timing_train_by_dow")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load peak timing by weekday: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => a.dow - b.dow);
  const total = sorted.reduce((s, r) => s + r.n_peak, 0);
  const name = (d) => DAYS[d] ?? String(d);

  const chartData = sorted.map((r) => ({
    day: name(r.dow),
    "Peak rate (%)": r.rate_pct,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        When do peak hours occur? Training split, by weekday (UTC)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Share of training valid-target hours on each weekday that were peak
        hours. {total} peak hours in total.
      </p>

      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="day" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" unit="%" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
            />
            <Bar dataKey="Peak rate (%)" fill="#a78bfa" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Weekday</th>
              <th className="py-2 pr-4">dow</th>
              <th className="py-2 pr-4">Peak hours</th>
              <th className="py-2 pr-4">Peak rate %</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.dow} className="border-t border-white/10">
                <td className="py-2 pr-4">{name(r.dow)}</td>
                <td className="py-2 pr-4">{r.dow}</td>
                <td className="py-2 pr-4">{r.n_peak}</td>
                <td className="py-2 pr-4">{r.rate_pct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Weekdays follow the pandas convention (0 = Monday) and are taken from
        UTC timestamps. Only the training split is shown. Whether this pattern
        is stable over the two training years was not examined.
      </p>
    </section>
  );
}