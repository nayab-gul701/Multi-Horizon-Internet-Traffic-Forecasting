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

// Notebook 03: weekday = dayofweek of the Europe/Prague local date, 0 = Monday.
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const name = (d) => DAYS[d] ?? String(d);

export default function EdaWeekday() {
  const [rows, setRows] = useState([]);
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        const inst = res.data.data.selected_institution;
        setInstitution(inst);
        return api.get("/eda/weekday_profile", { params: { institution: inst } });
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the weekday profile: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => a.weekday - b.weekday);
  const lo = sorted.reduce((a, b) => (b.mean < a.mean ? b : a));
  const hi = sorted.reduce((a, b) => (b.mean > a.mean ? b : a));

  const chartData = sorted.map((r) => ({
    weekday: name(r.weekday),
    "Mean (GB/hour)": r.mean / 1e9,
    "Median (GB/hour)": r.median / 1e9,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Weekly pattern: traffic by weekday (local date)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Mean and median n_bytes for each weekday, {institution}. Lowest mean:{" "}
        {name(lo.weekday)} ({(lo.mean / 1e9).toFixed(1)} GB). Highest mean:{" "}
        {name(hi.weekday)} ({(hi.mean / 1e9).toFixed(1)} GB).
      </p>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="weekday" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" unit=" GB" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(1) + " GB" : v)}
            />
            <Legend />
            <Bar dataKey="Mean (GB/hour)" fill="#a78bfa" />
            <Bar dataKey="Median (GB/hour)" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Weekday</th>
              <th className="py-2 pr-4">Mean (GB)</th>
              <th className="py-2 pr-4">Median (GB)</th>
              <th className="py-2 pr-4">Normalized mean</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.weekday} className="border-t border-white/10">
                <td className="py-2 pr-4">{name(r.weekday)}</td>
                <td className="py-2 pr-4">{(r.mean / 1e9).toFixed(1)}</td>
                <td className="py-2 pr-4">{(r.median / 1e9).toFixed(1)}</td>
                <td className="py-2 pr-4">{r.normalized_mean.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        The weekday of each hour is taken from the Europe/Prague local date (the
        file stores 0 for Monday up to 6 for Sunday), so it can differ from the
        UTC date for the late-evening hours. Normalized mean is the mean of that
        weekday divided by the mean of the whole series, so 1.0 means the overall
        average. GB means 10^9 bytes. This is a descriptive profile of the full
        series; it does not show how stable the pattern is over time.
      </p>
    </section>
  );
}