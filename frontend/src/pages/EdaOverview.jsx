import { useEffect, useState } from "react";
import { api } from "../api";

const fmt = (v) =>
  typeof v === "number" ? v.toLocaleString("en-US") : String(v);

const gb = (v) =>
  typeof v === "number" ? (v / 1e9).toFixed(1) + " GB" : "n/a";

const utc = (s) =>
  typeof s === "string" ? s.replace("T", " ").replace("+00:00", " UTC") : "n/a";

const yesNo = (v) => (v === true ? "Yes" : v === false ? "No" : "n/a");

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function EdaOverview() {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => setD(res.data.data))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200">
        Could not load the dataset summary: {error}
      </div>
    );
  }
  if (!d) {
    return <p className="text-gray-400">Loading...</p>;
  }

  const constCols = Array.isArray(d.constant_feature_columns)
    ? d.constant_feature_columns
    : [];

  return (
    <div>
      <h1 className="text-3xl font-bold text-violet-400">Data and EDA</h1>
      <p className="mt-1 text-sm text-gray-400">
        Dataset: {d.dataset}. Target: n_bytes (bytes per hour), hourly, UTC.
      </p>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
        <h2 className="text-xl font-semibold text-violet-400">Dataset overview</h2>
        <p className="mt-1 text-sm text-gray-400">
          Selected institution: {d.selected_institution}. The institution ranking
          also suggested {d.suggested_by_ranking}.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card label="Timeline hours" value={fmt(d.timeline_hours)} sub="hourly slots" />
          <Card label="Observed hours" value={fmt(d.observed_hours)} />
          <Card
            label="Missing hours"
            value={fmt(d.missing_hours)}
            sub={fmt(d.missing_percent) + "% of the timeline"}
          />
          <Card
            label="Gap blocks"
            value={fmt(d.gap_blocks)}
            sub={"longest: " + fmt(d.longest_gap_hours) + " hours"}
          />
          <Card label="Outliers flagged" value={fmt(d.outliers_flagged)} />
          <Card label="n_bytes mean" value={gb(d.n_bytes_mean)} sub="per hour" />
          <Card label="n_bytes median" value={gb(d.n_bytes_median)} sub="per hour" />
          <Card label="n_bytes max" value={gb(d.n_bytes_max)} sub="per hour" />
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-400">
              <tr>
                <th className="py-2 pr-4">Item</th>
                <th className="py-2 pr-4">Value</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Timeline start</td>
                <td className="py-2 pr-4">{utc(d.timeline_start_utc)}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Timeline end</td>
                <td className="py-2 pr-4">{utc(d.timeline_end_utc)}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Observed + missing hours</td>
                <td className="py-2 pr-4">
                  {fmt(d.observed_hours)} + {fmt(d.missing_hours)}
                </td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">n_bytes mean (bytes/hour)</td>
                <td className="py-2 pr-4">{fmt(Math.round(d.n_bytes_mean))}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">n_bytes median (bytes/hour)</td>
                <td className="py-2 pr-4">{fmt(d.n_bytes_median)}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">n_bytes max (bytes/hour)</td>
                <td className="py-2 pr-4">{fmt(d.n_bytes_max)}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Constant feature columns</td>
                <td className="py-2 pr-4">
                  {constCols.length === 0 ? "None" : constCols.join(", ")}
                </td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Calendar file available</td>
                <td className="py-2 pr-4">{yesNo(d.calendar_files_available)}</td>
              </tr>
              <tr className="border-t border-white/10">
                <td className="py-2 pr-4">Outages file available</td>
                <td className="py-2 pr-4">{yesNo(d.outages_file_available)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          GB here means 10^9 bytes. The mean is above the median. This section
          shows the dataset summary only; how the gaps were handled is described
          in preprocessing, and matching the gaps with the outages file is not
          shown here. More EDA sections are added only after their exports have
          been inspected.
        </p>
      </section>
    </div>
  );
}