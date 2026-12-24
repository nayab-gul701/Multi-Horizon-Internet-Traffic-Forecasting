import { useEffect, useState } from "react";
import { api } from "../api";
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

const HS = [1, 6, 24];

const SPLITS = [
  {
    key: "validation",
    label: "Validation",
    chunk: "retrain_validation_by_chunk",
    overall: "retrain_validation_P0_vs_P1",
  },
  {
    key: "test",
    label: "Test (exploratory)",
    chunk: "retrain_test_by_chunk",
    overall: "retrain_test_P0_vs_P1",
  },
];

const C_P0 = "#a78bfa";
const C_P1 = "#00bfff";

const num = (v) => Number(v);
const fmt = (v) => num(v).toFixed(2);
const sign = (v) => (v > 0 ? "+" : "") + v.toFixed(2);

function wavg(rows, field) {
  const n = rows.reduce((a, r) => a + num(r.n), 0);
  return rows.reduce((a, r) => a + num(r.n) * num(r[field]), 0) / n;
}

export default function DriftRetrainChunks() {
  const [data, setData] = useState(null);
  const [split, setSplit] = useState("validation");
  const [h, setH] = useState(1);

  useEffect(() => {
    let off = false;
    async function load() {
      const out = {};
      for (const s of SPLITS) {
        out[s.key] = { chunks: null, overall: null, error: null };
        try {
          const c = await api.get(`/drift/${s.chunk}`);
          out[s.key].chunks = c.data.rows || [];
        } catch (e) {
          out[s.key].error = String(e.message || e);
        }
        try {
          const o = await api.get(`/drift/${s.overall}`);
          out[s.key].overall = o.data.rows || null;
        } catch (e) {
          out[s.key].overall = null;
        }
      }
      if (!off) setData(out);
    }
    load();
    return () => {
      off = true;
    };
  }, []);

  if (!data) return <p className="mt-10 text-slate-400">Loading chunk results...</p>;

  const cur = data[split];
  const label = SPLITS.find((s) => s.key === split).label;

  if (cur.error || !cur.chunks) {
    return (
      <section className="mt-10">
        <h2 className="text-xl font-bold text-violet-300">Retraining by 720-hour chunk: P0 vs P1</h2>
        <p className="mt-2 text-sm text-red-300">Could not load chunk results: {cur.error}</p>
      </section>
    );
  }

  const all = cur.chunks.map((r) => ({
    h: num(r.h),
    k: num(r.k),
    n: num(r.n),
    p0: num(r.SMAPE_P0),
    p1: num(r.SMAPE_P1),
  }));
  const rows = all.filter((r) => r.h === h).sort((a, b) => a.k - b.k);
  const chartData = rows.map((r) => ({ name: `chunk ${r.k}`, P0: r.p0, P1: r.p1 }));

  // last row: prefer the notebook's own overall file, otherwise compute from chunks
  const fileRow = cur.overall ? cur.overall.find((r) => num(r.h) === h) : null;
  const total = fileRow
    ? { n: num(fileRow.n), p0: num(fileRow.SMAPE_P0), p1: num(fileRow.SMAPE_P1), source: "file" }
    : {
        n: rows.reduce((a, r) => a + r.n, 0),
        p0: wavg(rows.map((r) => ({ n: r.n, v: r.p0 })).map((r) => ({ n: r.n, SMAPE_P0: r.v })), "SMAPE_P0"),
        p1: wavg(rows.map((r) => ({ n: r.n, SMAPE_P1: r.p1 })), "SMAPE_P1"),
        source: "computed",
      };
  const nMismatch = total.n !== rows.reduce((a, r) => a + r.n, 0);

  const better = all.filter((r) => r.p1 < r.p0).length;
  const ks = [...new Set(all.map((r) => r.k))].sort((a, b) => a - b);
  const worseEverywhere = ks.filter((k) => {
    const g = all.filter((r) => r.k === k);
    return g.length > 0 && g.every((r) => r.p1 > r.p0);
  });

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold text-violet-300">
        Retraining by 720-hour chunk: P0 vs P1 ({label.toLowerCase()})
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        SMAPE (%) in each 720-hour chunk of the {split} split for policies P0 (fitted on train only) and P1
        (refitted at each chunk start). Lower is better.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {SPLITS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSplit(s.key)}
            className={
              "rounded-lg px-3 py-1 text-sm " +
              (split === s.key ? "bg-violet-500/30 text-violet-200" : "bg-white/5 text-slate-300 hover:bg-white/10")
            }
          >
            {s.label}
          </button>
        ))}
        <span className="mx-2 text-slate-600">|</span>
        {HS.map((x) => (
          <button
            key={x}
            onClick={() => setH(x)}
            className={
              "rounded-lg px-3 py-1 text-sm " +
              (h === x ? "bg-violet-500/30 text-violet-200" : "bg-white/5 text-slate-300 hover:bg-white/10")
            }
          >
            h={x}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
                contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }}
                formatter={(v) => Number(v).toFixed(2)}
              />
              <Legend />
              <Bar dataKey="P0" name="P0 (train only)" fill={C_P0} />
              <Bar dataKey="P1" name="P1 (refit every 720 h)" fill={C_P1} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr className="border-b border-white/10">
                <th className="py-2 pr-4">h</th>
                <th className="py-2 pr-4">Chunk k</th>
                <th className="py-2 pr-4">n</th>
                <th className="py-2 pr-4">SMAPE P0 %</th>
                <th className="py-2 pr-4">SMAPE P1 %</th>
                <th className="py-2 pr-4">P1 - P0 (computed)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.k} className="border-b border-white/5">
                  <td className="py-2 pr-4">{r.h}</td>
                  <td className="py-2 pr-4">{r.k}</td>
                  <td className="py-2 pr-4">{r.n}</td>
                  <td className="py-2 pr-4">{fmt(r.p0)}</td>
                  <td className="py-2 pr-4">{fmt(r.p1)}</td>
                  <td className="py-2 pr-4">{sign(r.p1 - r.p0)}</td>
                </tr>
              ))}
              <tr className="border-t border-white/20 font-semibold">
                <td className="py-2 pr-4">{h}</td>
                <td className="py-2 pr-4">{total.source === "file" ? "Overall" : "all (n-weighted, computed)"}</td>
                <td className="py-2 pr-4">{total.n}</td>
                <td className="py-2 pr-4">{fmt(total.p0)}</td>
                <td className="py-2 pr-4">{fmt(total.p1)}</td>
                <td className="py-2 pr-4">{sign(total.p1 - total.p0)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {nMismatch && (
          <p className="mt-2 text-xs text-amber-300">
            Warning: the overall n differs from the sum of the chunk n values.
          </p>
        )}

        <p className="mt-3 text-xs text-slate-500">
          P1 is lower than P0 in {better} of {all.length} chunk and horizon cells of the {split} split.
          {worseEverywhere.length > 0 &&
            ` P1 is worse than P0 at all three horizons in chunk ${worseEverywhere.join(", ")}.`}{" "}
          {total.source === "file"
            ? "The last row is the overall result for the whole split, so it can differ by 0.01 from a re-weighting of the rounded chunk values."
            : "The last row is computed on this page from the rounded chunk values (n-weighted) and can differ by 0.01 from the notebook."}{" "}
          {split === "validation"
            ? "The pre-set retraining rule failed (notebook 10, step 10.8), so P0 stays selected. The differences are small, so the bars look similar; use the table. Why some chunks have higher error was not tested."
            : "This is the pre-declared second comparison of notebook 10 (step 10.9) on the test split, which was already evaluated once and is not a clean holdout. The rule flag is a validation result: P0 stays selected whatever this table shows. Why the chunks differ, and the effect of random subsampling, were not investigated."}
        </p>
      </div>
    </section>
  );
}
