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

// Notebook 03: mean rank over these four criteria (lower mean rank = better).
const CRITERIA = [
  { key: "Seasonal R2", asc: false, label: "Seasonal R2" },
  { key: "ACF lag 168", asc: false, label: "ACF lag 168" },
  { key: "Outlier rate (%)", asc: true, label: "Outlier rate" },
  { key: "CV (log10)", asc: true, label: "CV (log10)" },
];

// Rank with ties averaged (same as the pandas default).
function rankOf(rows, key, asc) {
  const vals = rows.map((r) => r[key]);
  return vals.map((v) => {
    const better = vals.filter((w) => (asc ? w < v : w > v)).length;
    const equal = vals.filter((w) => w === v).length;
    return better + 1 + (equal - 1) / 2;
  });
}

const f3 = (v) => (typeof v === "number" ? v.toFixed(3) : "n/a");

export default function EdaSuitability() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        setSelected(res.data.data.selected_institution);
        return api.get("/eda/institution_suitability");
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the institution suitability table: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const MEAN = "Mean rank (lower = better)";
  const sorted = [...rows].sort((a, b) => a[MEAN] - b[MEAN]);
  const best = sorted[0];

  const ranksByKey = {};
  CRITERIA.forEach((c) => {
    ranksByKey[c.key] = rankOf(sorted, c.key, c.asc);
  });
  const computed = sorted.map((r, i) => {
    const rs = CRITERIA.map((c) => ranksByKey[c.key][i]);
    return { inst: r.Institution, rs, mean: rs.reduce((s, x) => s + x, 0) / rs.length };
  });
  const maxDiff = Math.max(
    ...sorted.map((r, i) => Math.abs(r[MEAN] - computed[i].mean))
  );

  const chartData = sorted.map((r) => ({
    inst: r.Institution,
    "Mean rank": r[MEAN],
  }));

  const verdict =
    selected === best.Institution
      ? `${selected}, the institution used in this project, has the lowest mean rank (${best[MEAN].toFixed(2)}).`
      : `${selected} is used in this project, but ${best.Institution} has the lowest mean rank (${best[MEAN].toFixed(2)}).`;

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Why this institution: suitability comparison
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        {rows.length} candidate institutions compared. {verdict}
      </p>

      <div className="mt-4 h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="inst" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[0, 3]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(2) : v)}
            />
            <Bar dataKey="Mean rank">
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.inst === selected ? "#a78bfa" : "#475569"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3 className="mt-4 text-sm font-semibold text-violet-300">
        Measures per institution
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Institution</th>
              <th className="py-2 pr-4">Observed hours</th>
              <th className="py-2 pr-4">Missing %</th>
              <th className="py-2 pr-4">Longest gap (h)</th>
              <th className="py-2 pr-4">Mean n_bytes (GB)</th>
              <th className="py-2 pr-4">CV (raw)</th>
              <th className="py-2 pr-4">CV (log10)</th>
              <th className="py-2 pr-4">Seasonal R2</th>
              <th className="py-2 pr-4">ACF lag 24</th>
              <th className="py-2 pr-4">ACF lag 168</th>
              <th className="py-2 pr-4">Outlier rate %</th>
              <th className="py-2 pr-4">Mean rank</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr
                key={r.Institution}
                className={
                  "border-t border-white/10 " +
                  (r.Institution === selected ? "bg-violet-400/10" : "")
                }
              >
                <td className="py-2 pr-4">{r.Institution}</td>
                <td className="py-2 pr-4">{r["Observed hours"].toLocaleString("en-US")}</td>
                <td className="py-2 pr-4">{f3(r["Missing (%)"])}</td>
                <td className="py-2 pr-4">{r["Longest gap (h)"]}</td>
                <td className="py-2 pr-4">{(r["Mean n_bytes"] / 1e9).toFixed(2)}</td>
                <td className="py-2 pr-4">{f3(r["CV (raw)"])}</td>
                <td className="py-2 pr-4">{r["CV (log10)"].toFixed(4)}</td>
                <td className="py-2 pr-4">{f3(r["Seasonal R2"])}</td>
                <td className="py-2 pr-4">{f3(r["ACF lag 24"])}</td>
                <td className="py-2 pr-4">{f3(r["ACF lag 168"])}</td>
                <td className="py-2 pr-4">{f3(r["Outlier rate (%)"])}</td>
                <td className="py-2 pr-4">{r[MEAN].toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">
        Rank per criterion (1 = best), computed on this page
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Institution</th>
              {CRITERIA.map((c) => (
                <th key={c.key} className="py-2 pr-4">
                  {c.label} ({c.asc ? "lower" : "higher"} is better)
                </th>
              ))}
              <th className="py-2 pr-4">Mean of the four ranks</th>
            </tr>
          </thead>
          <tbody>
            {computed.map((c) => (
              <tr
                key={c.inst}
                className={
                  "border-t border-white/10 " +
                  (c.inst === selected ? "bg-violet-400/10" : "")
                }
              >
                <td className="py-2 pr-4">{c.inst}</td>
                {c.rs.map((x, i) => (
                  <td key={i} className="py-2 pr-4">
                    {x}
                  </td>
                ))}
                <td className="py-2 pr-4">{c.mean.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-400">
        Largest difference between the mean ranks computed here and the mean rank
        in the file: {maxDiff.toFixed(4)}.
      </p>

      <p className="mt-3 text-xs text-gray-500">
        As in notebook 03, the mean rank averages the ranks on four measures:
        seasonal R2 and ACF at lag 168 (higher is better), outlier rate and CV
        of log10 traffic (lower is better). Completeness (missing hours and
        longest gap) is almost identical for the three institutions and ACF lag 24
        and raw CV are shown but not ranked. The chosen institution is not best on
        every measure: its outlier rate is higher than that of another candidate.
        Mean n_bytes differs a lot between institutions (GB means 10^9 bytes),
        which is why the ranking uses scale-free measures. This is a descriptive
        choice of the series to model and says nothing about forecast accuracy.
      </p>
    </section>
  );
}