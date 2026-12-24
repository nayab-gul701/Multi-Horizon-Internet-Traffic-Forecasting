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

const fmtAdfP = (p) => (typeof p !== "number" ? "n/a" : p < 0.001 ? "< 0.001" : p.toFixed(3));
const fmtKpssP = (p) =>
  typeof p !== "number" ? "n/a" : p <= 0.01 ? "<= 0.01 (capped)" : p >= 0.1 ? ">= 0.1 (capped)" : p.toFixed(3);

export default function AnalysisTests() {
  const [sum, setSum] = useState(null);
  const [tests, setTests] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/analysis/json/analysis_summary"),
      api.get("/analysis/stationarity_tests"),
    ])
      .then(([a, t]) => {
        setSum(a.data.data);
        setTests(t.data.rows);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the autocorrelation and stationarity results: {error}
      </div>
    );
  }
  if (!sum || tests.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const acf = Object.entries(sum.level_acf_key_lags)
    .map(([lag, v]) => ({ lag: Number(lag), v }))
    .sort((a, b) => a.lag - b.lag);
  const band = 1.96 / Math.sqrt(sum.train_hours);
  const chartData = acf.map((r) => ({ lag: "lag " + r.lag, ACF: r.v }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Autocorrelation and stationarity of the training series
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Level series {sum.target}, {sum.train_hours.toLocaleString("en-US")} training hours.
      </p>

      <h3 className="mt-4 text-sm font-semibold text-violet-300">
        Autocorrelation of the level series at selected lags
      </h3>
      <div className="mt-2 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="lag" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" domain={[-0.2, 1]} ticks={[-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1]} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(3) : v)}
            />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <Bar dataKey="ACF" fill="#a78bfa" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Lag (h)</th>
              <th className="py-2 pr-4">ACF</th>
            </tr>
          </thead>
          <tbody>
            {acf.map((r) => (
              <tr key={r.lag} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.lag}</td>
                <td className="py-2 pr-4">{r.v.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">
        Stationarity tests (ADF and KPSS)
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Series</th>
              <th className="py-2 pr-4">n</th>
              <th className="py-2 pr-4">ADF stat</th>
              <th className="py-2 pr-4">ADF p</th>
              <th className="py-2 pr-4">ADF says</th>
              <th className="py-2 pr-4">KPSS stat</th>
              <th className="py-2 pr-4">KPSS p</th>
              <th className="py-2 pr-4">KPSS says</th>
              <th className="py-2 pr-4">Tests agree</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((r) => (
              <tr key={r.series} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.series}</td>
                <td className="py-2 pr-4">{r.n.toLocaleString("en-US")}</td>
                <td className="py-2 pr-4">{r["ADF stat"].toFixed(2)}</td>
                <td className="py-2 pr-4">{fmtAdfP(r["ADF p"])}</td>
                <td className="py-2 pr-4">{r["ADF says"]}</td>
                <td className="py-2 pr-4">{r["KPSS stat"].toFixed(3)}</td>
                <td className="py-2 pr-4">{fmtKpssP(r["KPSS p (capped 0.01-0.1)"])}</td>
                <td className="py-2 pr-4">{r["KPSS says"]}</td>
                <td className="py-2 pr-4">{r["ADF says"] === r["KPSS says"] ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        The ACF values are taken from the analysis summary. The lag 24 value is high
        and the lag 6 and lag 12 values are close to zero, which fits a daily cycle;
        the table shows only these selected lags, not the full ACF. For about{" "}
        {sum.train_hours.toLocaleString("en-US")} observations a rough 95% band
        around zero is plus or minus {band.toFixed(3)} (computed on this page as
        1.96 divided by the square root of the number of hours; it assumes
        independent observations, which hourly traffic is not). The ADF test has
        non-stationarity as its null hypothesis and the KPSS test has stationarity
        as its null, so they can disagree. For the level series they disagree, and
        both tests agree on the differenced series. The KPSS p-values are capped by
        the test tables, so a capped value means "at most" or "at least" that
        number. The "Tests agree" column is computed on this page. This is
        descriptive and does not say how well any model forecasts.
      </p>
    </section>
  );
}