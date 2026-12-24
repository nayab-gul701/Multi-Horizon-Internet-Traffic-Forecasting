import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const gb = (v) => (typeof v === "number" ? v / 1e9 : null);
const label = (h) => String(h).padStart(2, "0") + ":00";

export default function EdaHourly() {
  const [rows, setRows] = useState([]);
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        const inst = res.data.data.selected_institution;
        setInstitution(inst);
        return api.get("/eda/hourly_profile", { params: { institution: inst } });
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the hourly profile: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => a.hour_local - b.hour_local);
  const lo = sorted.reduce((a, b) => (b.mean < a.mean ? b : a));
  const hi = sorted.reduce((a, b) => (b.mean > a.mean ? b : a));

  const chartData = sorted.map((r) => ({
    hour: label(r.hour_local),
    "Mean (GB/hour)": gb(r.mean),
    "Median (GB/hour)": gb(r.median),
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Daily pattern: traffic by hour of the day (local time)
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Mean and median n_bytes for each local clock hour, {institution}. Lowest
        mean: {label(lo.hour_local)} ({(lo.mean / 1e9).toFixed(1)} GB). Highest
        mean: {label(hi.hour_local)} ({(hi.mean / 1e9).toFixed(1)} GB).
      </p>

      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="hour" stroke="#9ca3af" interval={1} />
            <YAxis stroke="#9ca3af" domain={[0, "auto"]} unit=" GB" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(1) + " GB" : v)}
            />
            <Legend />
            <Line type="monotone" dataKey="Mean (GB/hour)" stroke="#a78bfa" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Median (GB/hour)" stroke="#38bdf8" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 max-h-80 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Local hour</th>
              <th className="py-2 pr-4">Mean (GB)</th>
              <th className="py-2 pr-4">Median (GB)</th>
              <th className="py-2 pr-4">Normalized mean</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.hour_local} className="border-t border-white/10">
                <td className="py-2 pr-4">{label(r.hour_local)}</td>
                <td className="py-2 pr-4">{(r.mean / 1e9).toFixed(1)}</td>
                <td className="py-2 pr-4">{(r.median / 1e9).toFixed(1)}</td>
                <td className="py-2 pr-4">{r.normalized_mean.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Hours are local clock hours in Europe/Prague (UTC+1 in winter, UTC+2 in
        summer), not UTC. They must not be compared with the UTC-based peak
        timing on the Capacity page. Normalized mean is the mean of that hour
        divided by the mean of the whole series, so 1.0 means the overall
        average. GB means 10^9 bytes. This is a descriptive profile of the full
        series; it does not show how stable the pattern is over time.
      </p>
    </section>
  );
}