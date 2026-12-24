import { useEffect, useState } from "react";
import { api } from "../api";

const cellStyle = (v) => {
  if (typeof v !== "number") return {};
  const a = Math.min(Math.abs(v), 1) * 0.8;
  return {
    background: v >= 0 ? `rgba(167,139,250,${a})` : `rgba(245,158,11,${a})`,
  };
};

export default function EdaCorrMatrix() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/feature_correlation_selected")
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the correlation matrix: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const features = rows.map((r) => r.feature);
  const n = features.length;

  const pairs = [];
  let maxAsym = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = rows[i][features[j]];
      const b = rows[j][features[i]];
      if (typeof a === "number" && typeof b === "number") {
        pairs.push({ a: features[i], b: features[j], r: a });
        maxAsym = Math.max(maxAsym, Math.abs(a - b));
      }
    }
  }
  const top = [...pairs].sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 10);
  const strong = pairs.filter((p) => Math.abs(p.r) >= 0.9).length;

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Correlations between the features
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        {n} features, {pairs.length} distinct pairs. {strong} pairs have an
        absolute correlation of 0.9 or more. The matrix is mirrored across the
        diagonal (largest difference between mirrored cells: {maxAsym.toExponential(1)}).
      </p>

      <h3 className="mt-4 text-sm font-semibold text-violet-300">
        The 10 strongest pairs (by absolute value)
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">#</th>
              <th className="py-2 pr-4">Feature A</th>
              <th className="py-2 pr-4">Feature B</th>
              <th className="py-2 pr-4">Correlation</th>
            </tr>
          </thead>
          <tbody>
            {top.map((p, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-4">{i + 1}</td>
                <td className="py-2 pr-4">{p.a}</td>
                <td className="py-2 pr-4">{p.b}</td>
                <td className="py-2 pr-4" style={cellStyle(p.r)}>
                  {p.r.toFixed(3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">Full matrix</h3>
      <div className="mt-2 flex items-center gap-4 text-xs text-gray-300">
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
      <div className="mt-2 overflow-x-auto">
        <table className="text-xs">
          <thead className="text-gray-400">
            <tr>
              <th className="py-1 pr-2 text-left">Feature</th>
              {features.map((f) => (
                <th
                  key={f}
                  className="px-1 py-1 text-left"
                  style={{ writingMode: "vertical-rl", whiteSpace: "nowrap" }}
                >
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.feature} className="border-t border-white/10">
                <td className="py-1 pr-2 whitespace-nowrap">{r.feature}</td>
                {features.map((f) => (
                  <td
                    key={f}
                    className="px-1 py-1 text-center"
                    style={cellStyle(r[f])}
                  >
                    {typeof r[f] === "number" ? r[f].toFixed(2) : "n/a"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Each cell is the Spearman correlation between the feature in the row and
        the feature in the column, computed on the same hours. Colour only
        encodes sign and size. Features with a high correlation to each other
        carry overlapping information, but this table does not show whether that
        matters for a forecast, and a strong correlation does not show cause. The
        first row (n_bytes) is the target; the lag 0 column in the lag section
        above equals that row.
      </p>
    </section>
  );
}