import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const TICKS = [-1, -0.5, 0, 0.5, 1];
const f3 = (v) => (typeof v === "number" ? v.toFixed(3) : "n/a");
const KEY_LAGS = [1, 2, 23, 24, 25, 47, 48, 72];

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

function Corr({ title, data, dataKey, color, band }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-violet-300">{title}</h4>
      <div className="mt-1 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="lag" stroke="#9ca3af" interval={5} />
            <YAxis stroke="#9ca3af" domain={[-1, 1]} ticks={TICKS} />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              labelFormatter={(l) => "lag " + l}
              formatter={(v) => (typeof v === "number" ? v.toFixed(3) : v)}
            />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <ReferenceLine y={band} stroke="#f59e0b" strokeDasharray="4 4" />
            <ReferenceLine y={-band} stroke="#f59e0b" strokeDasharray="4 4" />
            <Bar dataKey={dataKey} fill={color} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function AnalysisCharts() {
  const [sum, setSum] = useState(null);
  const [rows, setRows] = useState([]);
  const [trend, setTrend] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/analysis/json/analysis_summary"),
      api.get("/analysis/acf_pacf_candidates"),
      api.get("/analysis/stl_trend_daily"),
    ])
      .then(([a, b, c]) => {
        setSum(a.data.data);
        setRows(b.data.rows);
        setTrend(c.data.rows);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the ACF/PACF and trend results: {error}
      </div>
    );
  }
  if (!sum || rows.length === 0 || trend.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const band = 1.96 / Math.sqrt(sum.train_hours);
  const names = [...new Set(rows.map((r) => r.series))];

  const tvals = trend.map((r) => r.trend_log10);
  const tmin = trend.reduce((a, b) => (b.trend_log10 < a.trend_log10 ? b : a));
  const tmax = trend.reduce((a, b) => (b.trend_log10 > a.trend_log10 ? b : a));
  const trendData = trend.map((r) => ({
    day: r.timestamp_utc.slice(0, 10),
    "Trend (log10)": r.trend_log10,
  }));
  const dayOf = (r) => r.timestamp_utc.slice(0, 10);

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        ACF and PACF of the differenced series, and the STL trend
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Training period only, {sum.target}. Lags 1 to 72. Dashed lines mark plus
        and minus {band.toFixed(3)}.
      </p>

      {names.map((name) => {
        const d = rows
          .filter((r) => r.series === name && r.lag >= 1)
          .sort((a, b) => a.lag - b.lag)
          .map((r) => ({ lag: r.lag, ACF: r.acf, PACF: r.pacf }));
        const key = d.filter((r) => KEY_LAGS.includes(r.lag));
        return (
          <div key={name} className="mt-6">
            <h3 className="text-sm font-semibold text-violet-300">{name}</h3>
            <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Corr title="ACF" data={d} dataKey="ACF" color="#a78bfa" band={band} />
              <Corr title="PACF" data={d} dataKey="PACF" color="#38bdf8" band={band} />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-gray-400">
                  <tr>
                    <th className="py-2 pr-4">Lag (h)</th>
                    <th className="py-2 pr-4">ACF</th>
                    <th className="py-2 pr-4">PACF</th>
                  </tr>
                </thead>
                <tbody>
                  {key.map((r) => (
                    <tr key={r.lag} className="border-t border-white/10">
                      <td className="py-2 pr-4">{r.lag}</td>
                      <td className="py-2 pr-4">{f3(r.ACF)}</td>
                      <td className="py-2 pr-4">{f3(r.PACF)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      <h3 className="mt-8 text-sm font-semibold text-violet-300">
        STL trend component (daily values)
      </h3>
      <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Days" value={trend.length.toLocaleString("en-US")} sub="computed on this page" />
        <Card label="First day" value={dayOf(trend[0])} />
        <Card label="Last day" value={dayOf(trend[trend.length - 1])} />
        <Card
          label="Lowest / highest"
          value={tmin.trend_log10.toFixed(2) + " / " + tmax.trend_log10.toFixed(2)}
          sub={dayOf(tmin) + " / " + dayOf(tmax)}
        />
      </div>
      <div className="mt-3 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="day" stroke="#9ca3af" minTickGap={60} />
            <YAxis
              stroke="#9ca3af"
              domain={[Math.floor(Math.min(...tvals) * 10) / 10, Math.ceil(Math.max(...tvals) * 10) / 10]}
            />
            <Tooltip
              contentStyle={{ background: "#0b1020", border: "1px solid #ffffff20" }}
              formatter={(v) => (typeof v === "number" ? v.toFixed(3) : v)}
            />
            <Line type="monotone" dataKey="Trend (log10)" stroke="#a78bfa" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Each bar is the autocorrelation (ACF) or partial autocorrelation (PACF) of
        the series named above the charts, after the differencing shown in its
        name. The band is computed on this page as 1.96 divided by the square root
        of the number of training hours; it assumes independent observations, so
        it is only a rough guide. In the series with seasonal and ordinary
        differencing the ACF has a clear negative value at lag 24 and almost
        nothing between lags 2 and 22, and the series with only seasonal
        differencing decays slowly; these are the patterns used to choose the SARIMA
        candidates. The trend chart shows the daily STL trend on a log10 scale and
        its vertical axis does not start at zero, so the size of the swings looks
        larger than it is in bytes. The trend moves a lot from day to day and
        contains short dips; the file does not say why. This is descriptive and
        does not say how well any model forecasts.
      </p>
    </section>
  );
}