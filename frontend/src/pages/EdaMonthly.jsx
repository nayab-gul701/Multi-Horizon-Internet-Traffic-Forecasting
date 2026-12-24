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

const gb1 = (v) => (v / 1e9).toFixed(1);

export default function EdaMonthly() {
  const [rows, setRows] = useState([]);
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        const inst = res.data.data.selected_institution;
        setInstitution(inst);
        return api.get("/eda/monthly_traffic", { params: { institution: inst } });
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the monthly traffic: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => (a.month < b.month ? -1 : 1));
  const lo = sorted.reduce((a, b) => (b.mean < a.mean ? b : a));
  const hi = sorted.reduce((a, b) => (b.mean > a.mean ? b : a));
  const totalCount = sorted.reduce((s, r) => s + r.count, 0);
  const ym = (m) => String(m).slice(0, 7);

  const chartData = sorted.map((r) => ({
    month: ym(r.month),
    "Mean (GB/hour)": r.mean / 1e9,
    "Median (GB/hour)": r.median / 1e9,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Long-term pattern: traffic by calendar month
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Mean and median n_bytes per month, {institution}. Lowest mean: {ym(lo.month)} (
        {gb1(lo.mean)} GB). Highest mean: {ym(hi.month)} ({gb1(hi.mean)} GB).
        Observed hours across all months: {totalCount.toLocaleString("en-US")}.
      </p>

      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="month" stroke="#9ca3af" interval={2} />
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

      <div className="mt-4 max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Month</th>
              <th className="py-2 pr-4">Observed hours</th>
              <th className="py-2 pr-4">Mean (GB)</th>
              <th className="py-2 pr-4">Median (GB)</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.month} className="border-t border-white/10">
                <td className="py-2 pr-4">{ym(r.month)}</td>
                <td className="py-2 pr-4">{r.count}</td>
                <td className="py-2 pr-4">{gb1(r.mean)}</td>
                <td className="py-2 pr-4">{gb1(r.median)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        A full month has 672 to 744 hours. The first month starts on 9 October
        2023 and some months have fewer observed hours because of gaps, so read
        each mean together with its count. In both 2024 and 2025 the mean is
        lowest in July to September; this rests on two yearly cycles only and
        is a hypothesis, not an established seasonal effect. The two highest
        months are February and March 2026, above every earlier month. This
        section is descriptive; it does not explain the changes.
      </p>
    </section>
  );
}