import { useEffect, useState } from "react";
import { api } from "../api";

const lagNum = (k) => Number(k.replace("lag_", ""));

const cellStyle = (v) => {
  if (typeof v !== "number") return {};
  const a = Math.min(Math.abs(v), 1) * 0.8;
  return {
    background:
      v >= 0 ? `rgba(167,139,250,${a})` : `rgba(245,158,11,${a})`,
  };
};

export default function EdaLagCorr() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [sortKey, setSortKey] = useState("lag_0");

  useEffect(() => {
    api
      .get("/eda/lagged_feature_correlation_selected")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the lagged correlations: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const lagKeys = Object.keys(rows[0])
    .filter((k) => k.startsWith("lag_"))
    .sort((a, b) => lagNum(a) - lagNum(b));

  const sorted = [...rows].sort(
    (a, b) => Math.abs(b[sortKey]) - Math.abs(a[sortKey])
  );
  const top = sorted[0];

  const btn = (active) =>
    "rounded-lg px-3 py-1 text-sm border " +
    (active
      ? "border-violet-400 bg-violet-400/20 text-violet-300"
      : "border-white/10 bg-white/5 text-gray-300 hover:bg-white/10");

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Feature correlations at different lags
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        {rows.length} features. Sorted by the absolute correlation at{" "}
        {sortKey.replace("_", " ")}: the strongest is {top.feature} (
        {top[sortKey].toFixed(3)}).
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-gray-400">Sort by:</span>
        {lagKeys.map((k) => (
          <button key={k} className={btn(sortKey === k)} onClick={() => setSortKey(k)}>
            {k.replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-gray-300">
        <span>
          <span
            className="mr-1 inline-block h-3 w-3 rounded-sm"
            style={{ background: "rgba(167,139,250,0.8)" }}
          />
          positive
        </span>
        <span>
          <span
            className="mr-1 inline-block h-3 w-3 rounded-sm"
            style={{ background: "rgba(245,158,11,0.8)" }}
          />
          negative
        </span>
        <span>darker = stronger</span>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Feature</th>
              {lagKeys.map((k) => (
                <th key={k} className="py-2 pr-4">
                  {k.replace("_", " ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.feature} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.feature}</td>
                {lagKeys.map((k) => (
                  <td key={k} className="py-2 pr-4" style={cellStyle(r[k])}>
                    {typeof r[k] === "number" ? r[k].toFixed(3) : "n/a"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Each cell is the Spearman correlation between n_bytes at time t and the
        feature at time t minus the lag in the column header. Lag 0 is the same
        hour and is not available when that hour is forecast, so only the lagged
        columns could be used by a forecasting model. Colour only encodes the
        size and sign of the value. This is a descriptive view: a strong
        correlation does not show that a feature helps a forecast, and the
        multivariate model did not beat the univariate one (notebook 09 rule
        FAILED).
      </p>
    </section>
  );
}