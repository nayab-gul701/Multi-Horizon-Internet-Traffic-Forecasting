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

const when = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");
const gb1 = (v) => (typeof v === "number" ? (v / 1e9).toFixed(1) : "n/a");
const fmtP = (p) =>
  typeof p !== "number" ? "n/a" : p < 0.001 ? p.toExponential(1) : p.toFixed(3);

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function EdaSegments() {
  const [segs, setSegs] = useState([]);
  const [drift, setDrift] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/eda/json/eda_summary"),
      api.get("/eda/segments_selected"),
      api.get("/eda/gap_drift_check_selected"),
    ])
      .then(([s, a, b]) => {
        setSummary(s.data.data);
        setSegs(a.data.rows);
        setDrift(b.data.rows);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the segments: {error}
      </div>
    );
  }
  if (segs.length === 0 || !summary) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sortedSegs = [...segs].sort((a, b) => a.start_id - b.start_id);
  const segHours = sortedSegs.reduce((s, r) => s + r.hours, 0);
  const inside = sortedSegs.reduce((s, r) => s + r.missing_inside, 0);
  const between = summary.timeline_hours - segHours;
  const check =
    between + inside === summary.missing_hours
      ? `${between} hours lie between segments and ${inside} missing hours lie inside segments; together ${between + inside}, which matches the ${summary.missing_hours} missing hours in the dataset summary.`
      : `${between} hours lie between segments and ${inside} inside segments; together ${between + inside}, which does NOT match the ${summary.missing_hours} missing hours in the dataset summary.`;

  const gapBefore = (i) =>
    i === 0 ? null : sortedSegs[i].start_id - sortedSegs[i - 1].end_id - 1;

  const segChart = sortedSegs.map((r) => ({
    segment: "Segment " + r.segment,
    "Hours in segment": r.hours,
  }));

  const driftRows = [...drift]
    .sort((a, b) => a.gap_start_id - b.gap_start_id)
    .map((d) => {
      const prev = sortedSegs.find((s) => s.end_id + 1 === d.gap_start_id);
      return { ...d, afterSeg: prev ? "after segment " + prev.segment : "n/a" };
    });
  const driftChart = driftRows.flatMap((d) => [
    {
      label: d.gap_hours + " h gap",
      "Before the gap": d.median_before / 1e9,
      "After the gap": d.median_after / 1e9,
    },
  ]);

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Continuous segments and the long outages between them
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Gaps of 24 hours or more split the series into continuous segments. {check}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Segments" value={sortedSegs.length} />
        <Card
          label="Longest segment"
          value={Math.max(...sortedSegs.map((r) => r.hours)).toLocaleString("en-US") + " h"}
        />
        <Card label="Hours between segments" value={between} sub="long gaps" />
        <Card label="Missing inside segments" value={inside} sub="short gaps" />
      </div>

      <div className="mt-4 h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={segChart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="segment" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, "auto"]} unit=" h" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toLocaleString("en-US") + " h" : v)}
            />
            <Bar dataKey="Hours in segment" fill="#a78bfa" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Segment</th>
              <th className="py-2 pr-4">Start (UTC)</th>
              <th className="py-2 pr-4">End (UTC)</th>
              <th className="py-2 pr-4">Hours</th>
              <th className="py-2 pr-4">Days</th>
              <th className="py-2 pr-4">Missing inside</th>
              <th className="py-2 pr-4">Gap before (h, computed)</th>
            </tr>
          </thead>
          <tbody>
            {sortedSegs.map((r, i) => (
              <tr key={r.segment} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.segment}</td>
                <td className="py-2 pr-4">{when(r.start_utc)}</td>
                <td className="py-2 pr-4">{when(r.end_utc)}</td>
                <td className="py-2 pr-4">{r.hours.toLocaleString("en-US")}</td>
                <td className="py-2 pr-4">{r.days}</td>
                <td className="py-2 pr-4">{r.missing_inside}</td>
                <td className="py-2 pr-4">{gapBefore(i) === null ? "-" : gapBefore(i)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">
        Did the traffic change across each long gap?
      </h3>
      <p className="mt-1 text-xs text-gray-400">
        For each gap, the 28 days (672 hours) before and after are compared on
        log10 traffic with a two-sample Kolmogorov-Smirnov (KS) test. Medians are
        shown back in bytes.
      </p>

      <div className="mt-3 h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={driftChart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="label" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, "auto"]} unit=" GB" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(1) + " GB" : v)}
            />
            <Legend />
            <Bar dataKey="Before the gap" fill="#38bdf8" />
            <Bar dataKey="After the gap" fill="#f59e0b" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Gap</th>
              <th className="py-2 pr-4">Gap hours</th>
              <th className="py-2 pr-4">n before</th>
              <th className="py-2 pr-4">n after</th>
              <th className="py-2 pr-4">Median before (GB)</th>
              <th className="py-2 pr-4">Median after (GB)</th>
              <th className="py-2 pr-4">Median ratio</th>
              <th className="py-2 pr-4">KS statistic</th>
              <th className="py-2 pr-4">KS p-value</th>
              <th className="py-2 pr-4">p below 0.05</th>
            </tr>
          </thead>
          <tbody>
            {driftRows.map((d) => (
              <tr key={d.gap_start_id} className="border-t border-white/10">
                <td className="py-2 pr-4">{d.afterSeg}</td>
                <td className="py-2 pr-4">{d.gap_hours}</td>
                <td className="py-2 pr-4">{d.n_before}</td>
                <td className="py-2 pr-4">{d.n_after}</td>
                <td className="py-2 pr-4">{gb1(d.median_before)}</td>
                <td className="py-2 pr-4">{gb1(d.median_after)}</td>
                <td className="py-2 pr-4">{d["median_ratio_after/before"].toFixed(3)}</td>
                <td className="py-2 pr-4">{d.KS_statistic.toFixed(3)}</td>
                <td className="py-2 pr-4">{fmtP(d.KS_p_value)}</td>
                <td className="py-2 pr-4">{d.KS_p_value < 0.05 ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        The "gap before" column and the hour check at the top are computed on this
        page from the segment boundaries; the "p below 0.05" column applies the
        usual 0.05 convention and is not part of the file. After the 380 hour
        outage the median changes by about 1% but the KS statistic is larger, so
        the shape of the distribution changed more than its middle. The KS test
        assumes independent observations and hourly traffic is correlated from
        hour to hour, so the p-values are only a rough signal. The check says
        nothing about why the traffic changed, and the chart bars use a linear
        axis starting at zero.
      </p>
    </section>
  );
}