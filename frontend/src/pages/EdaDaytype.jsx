import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const gb1 = (v) => (v / 1e9).toFixed(1);

export default function EdaDaytype() {
  const [rows, setRows] = useState([]);
  const [observed, setObserved] = useState(null);
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        const d = res.data.data;
        setObserved(d.observed_hours);
        setInstitution(d.selected_institution);
        return api.get("/eda/daytype_effect", {
          params: { institution: d.selected_institution },
        });
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the day type effect: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => b.ratio_vs_workday - a.ratio_vs_workday);
  const total = sorted.reduce((s, r) => s + r.hours, 0);
  const check =
    observed === null
      ? ""
      : total === observed
      ? `The hours add up to ${total.toLocaleString("en-US")}, which matches the observed hours in the dataset summary.`
      : `The hours add up to ${total.toLocaleString("en-US")}, which does NOT match the ${observed.toLocaleString("en-US")} observed hours in the dataset summary.`;

  const chartData = sorted.map((r) => ({
    day_type: r.day_type,
    "Ratio to workday median": r.ratio_vs_workday,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Traffic by day type
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Median n_bytes for workdays, weekends and holidays compared with the
        workday median, {institution}. {check}
      </p>

      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="day_type" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, 1.2]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(3) : v)}
            />
            <ReferenceLine y={1} stroke="#f59e0b" strokeDasharray="4 4" />
            <Bar dataKey="Ratio to workday median" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Day type</th>
              <th className="py-2 pr-4">Observed hours</th>
              <th className="py-2 pr-4">Share of hours %</th>
              <th className="py-2 pr-4">Median (GB)</th>
              <th className="py-2 pr-4">Ratio to workday median</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.day_type} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.day_type}</td>
                <td className="py-2 pr-4">{r.hours.toLocaleString("en-US")}</td>
                <td className="py-2 pr-4">{((100 * r.hours) / total).toFixed(1)}</td>
                <td className="py-2 pr-4">{gb1(r.median_n_bytes)}</td>
                <td className="py-2 pr-4">{r.ratio_vs_workday.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        The day type of each day comes from the weekends and holidays calendar,
        using the local date; days not listed in it count as workdays, and a day
        that is both a weekend and a holiday counts as a holiday. The dashed
        line marks a ratio of 1 (the workday median). The share column is
        computed on this page from the hours. Holidays cover only a small share
        of the hours, so their ratio rests on fewer observations. This section
        is descriptive and does not explain the differences. GB means 10^9 bytes.
      </p>
    </section>
  );
}