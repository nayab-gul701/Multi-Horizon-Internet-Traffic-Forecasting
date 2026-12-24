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

const when = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");
const gb2 = (v) => (typeof v === "number" ? (v / 1e9).toFixed(2) : "n/a");

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function EdaOutliers() {
  const [rows, setRows] = useState([]);
  const [summaryCount, setSummaryCount] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        setSummaryCount(res.data.data.outliers_flagged);
        return api.get("/eda/outlier_flags_selected");
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the outlier flags: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => (a.timestamp_utc < b.timestamp_utc ? -1 : 1));
  const nLow = sorted.filter((r) => r.outlier_dir === "low").length;
  const nHigh = sorted.filter((r) => r.outlier_dir === "high").length;
  const worst = sorted.reduce((a, b) => (Math.abs(b.robust_z) > Math.abs(a.robust_z) ? b : a));
  const nearGap = sorted.filter((r) => r.dist_to_gap <= 1).length;

  const check =
    summaryCount === null
      ? ""
      : sorted.length === summaryCount
      ? `The file has ${sorted.length} flagged hours, which matches the dataset summary.`
      : `The file has ${sorted.length} flagged hours, which does NOT match the ${summaryCount} in the dataset summary.`;

  const chartData = sorted.map((r, i) => ({
    label: String(i + 1),
    when: when(r.timestamp_utc),
    z: r.robust_z,
    gb: gb2(r.n_bytes),
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">Flagged outlier hours</h2>
      <p className="mt-1 text-sm text-gray-400">
        Hours flagged by a robust z-score on log10(n_bytes) after removing a 7-day
        rolling median; the flag is |z| greater than 5. {check}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Flagged hours" value={sorted.length} sub={nLow + " low, " + nHigh + " high"} />
        <Card
          label="Most extreme"
          value={"z = " + worst.robust_z.toFixed(2)}
          sub={when(worst.timestamp_utc) + " UTC, " + gb2(worst.n_bytes) + " GB"}
        />
        <Card label="Next to a gap" value={nearGap} sub="distance to gap of 1 hour or less" />
        <Card
          label="Farthest from a gap"
          value={Math.max(...sorted.map((r) => r.dist_to_gap)) + " h"}
        />
      </div>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="label" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[-12, 0]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              labelFormatter={(l, p) => (p && p[0] ? p[0].payload.when + " UTC" : l)}
              formatter={(v, n, p) => [Number(v).toFixed(2) + " (" + p.payload.gb + " GB)", "robust z"]}
            />
            <Bar dataKey="z">
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.z < 0 ? "#f59e0b" : "#38bdf8"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">#</th>
              <th className="py-2 pr-4">Time (UTC)</th>
              <th className="py-2 pr-4">n_bytes (GB)</th>
              <th className="py-2 pr-4">Robust z</th>
              <th className="py-2 pr-4">Direction</th>
              <th className="py-2 pr-4">Distance to gap (h)</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.id_time} className="border-t border-white/10">
                <td className="py-2 pr-4">{i + 1}</td>
                <td className="py-2 pr-4">{when(r.timestamp_utc)}</td>
                <td className="py-2 pr-4">{gb2(r.n_bytes)}</td>
                <td className="py-2 pr-4">{r.robust_z.toFixed(2)}</td>
                <td className="py-2 pr-4">{r.outlier_dir}</td>
                <td className="py-2 pr-4">{r.dist_to_gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        These hours are only flagged in the EDA; nothing is removed here. The
        treatment decision belongs to preprocessing, which is not on this page
        yet. Bars show the robust z-score in time order (number 1 is the earliest
        hour); all are negative, so every flagged hour is unusually low. GB means
        10^9 bytes. Why individual hours are low is not examined here.
      </p>
    </section>
  );
}