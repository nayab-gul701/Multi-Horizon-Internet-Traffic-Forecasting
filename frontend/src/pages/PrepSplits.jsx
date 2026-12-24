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

const ORDER = ["train", "validation", "test"];
const when = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");
const fmt = (v) => (typeof v === "number" ? v.toLocaleString("en-US") : "n/a");
const toDate = (s) => new Date(String(s).replace(" ", "T"));

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function PrepSplits() {
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/preprocessing/json/preprocessing_summary"),
      api.get("/preprocessing/split_summary"),
    ])
      .then(([a, b]) => {
        setSummary(a.data.data);
        setRows(b.data.rows);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the preprocessing summary: {error}
      </div>
    );
  }
  if (rows.length === 0 || !summary) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort(
    (a, b) => ORDER.indexOf(a.split) - ORDER.indexOf(b.split)
  );
  const tot = (k) => sorted.reduce((s, r) => s + r[k], 0);
  const train = sorted.find((r) => r.split === "train");

  const checks = [
    { label: "Hours in the timeline", file: tot("hours"), ref: summary.total_hours },
    { label: "Missing hours", file: tot("missing"), ref: summary.missing_hours },
    { label: "Replaced (clean) hours", file: tot("clean_hours"), ref: summary.clean_hours_replaced },
    { label: "Valid targets", file: tot("valid_targets"), ref: summary.valid_targets },
    ...sorted.map((r) => ({
      label: "Hours in " + r.split,
      file: r.hours,
      ref: summary.split_hours ? summary.split_hours[r.split] : null,
    })),
  ];
  const allMatch = checks.every((c) => c.file === c.ref);

  const identityOk = sorted.every(
    (r) => r.hours - r.missing - r.clean_hours === r.valid_targets
  );
  const contiguous = sorted.every((r, i) =>
    i === 0
      ? true
      : toDate(r.start_utc) - toDate(sorted[i - 1].end_utc) === 3600 * 1000
  );
  const overlap =
    summary.boundary_hours + summary.artifact_hours - summary.clean_hours_replaced;

  const chartData = sorted.map((r) => ({
    split: r.split,
    "Valid targets": r.valid_targets,
    Missing: r.missing,
    "Replaced (clean)": r.clean_hours,
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Preprocessing summary and the chronological split
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        {summary.institution}, target column {summary.target_column} on a{" "}
        {summary.log_transform} scale.{" "}
        {allMatch
          ? "All split totals match the preprocessing summary."
          : "Some split totals do NOT match the preprocessing summary (see the check table)."}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Timeline hours" value={fmt(summary.total_hours)} sub={summary.segments + " segments"} />
        <Card label="Missing hours" value={fmt(summary.missing_hours)} sub={summary.short_gap_hours_imputed + " short-gap hours imputed"} />
        <Card
          label="Replaced hours"
          value={summary.clean_hours_replaced}
          sub={`${summary.boundary_hours} boundary + ${summary.artifact_hours} artifact, ${overlap} counted in both (computed)`}
        />
        <Card label="Valid targets" value={fmt(summary.valid_targets)} />
      </div>

      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="split" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, "auto"]} unit=" h" />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? fmt(v) + " h" : v)}
            />
            <Legend />
            <Bar dataKey="Valid targets" stackId="a" fill="#a78bfa" />
            <Bar dataKey="Missing" stackId="a" fill="#f59e0b" />
            <Bar dataKey="Replaced (clean)" stackId="a" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Split</th>
              <th className="py-2 pr-4">Start (UTC)</th>
              <th className="py-2 pr-4">End (UTC)</th>
              <th className="py-2 pr-4">Hours</th>
              <th className="py-2 pr-4">Missing</th>
              <th className="py-2 pr-4">Replaced</th>
              <th className="py-2 pr-4">Valid targets</th>
              <th className="py-2 pr-4">Valid %</th>
              <th className="py-2 pr-4">Mean (GB)</th>
              <th className="py-2 pr-4">Mean vs train</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.split} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.split}</td>
                <td className="py-2 pr-4">{when(r.start_utc)}</td>
                <td className="py-2 pr-4">{when(r.end_utc)}</td>
                <td className="py-2 pr-4">{fmt(r.hours)}</td>
                <td className="py-2 pr-4">{fmt(r.missing)}</td>
                <td className="py-2 pr-4">{r.clean_hours}</td>
                <td className="py-2 pr-4">{fmt(r.valid_targets)}</td>
                <td className="py-2 pr-4">{((100 * r.valid_targets) / r.hours).toFixed(1)}</td>
                <td className="py-2 pr-4">{(r.mean_n_bytes / 1e9).toFixed(1)}</td>
                <td className="py-2 pr-4">
                  {train ? (r.mean_n_bytes / train.mean_n_bytes).toFixed(3) : "n/a"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">
        Checks against the preprocessing summary
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Quantity</th>
              <th className="py-2 pr-4">From the split file</th>
              <th className="py-2 pr-4">In the summary</th>
              <th className="py-2 pr-4">Match</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.label} className="border-t border-white/10">
                <td className="py-2 pr-4">{c.label}</td>
                <td className="py-2 pr-4">{fmt(c.file)}</td>
                <td className="py-2 pr-4">{fmt(c.ref)}</td>
                <td className="py-2 pr-4">{c.file === c.ref ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-400">
        In every split, hours minus missing minus replaced equals valid targets:{" "}
        {identityOk ? "Yes" : "No"}. Each split starts one hour after the previous
        one ends: {contiguous ? "Yes" : "No"}.
      </p>

      <p className="mt-3 text-xs text-gray-500">
        The split is chronological (70/15/15 of the timeline hours). Missing hours
        and replaced hours are not used as targets, so valid targets are fewer
        than hours; the checks above are computed on this page from the two
        files. Both long outages (50 h in March 2026 and 380 h in April-May 2026)
        fall in the test period, so only about 88% of test hours have a target.
        The mean level rises from train to test, so the test period is not like
        the training period. The test split was also looked at in later
        exploratory comparisons, so it is no longer a fully untouched holdout.
        GB means 10^9 bytes.
      </p>
    </section>
  );
}