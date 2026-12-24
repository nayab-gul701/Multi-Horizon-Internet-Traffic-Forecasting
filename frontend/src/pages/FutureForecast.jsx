import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { api } from "../api";

export default function FutureForecast() {
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [h, setH] = useState(24);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/models/forecast_vs_actual")
      .then((r) => setPast(r.data.rows.filter((x) => x.split === "test" && x.h === 1)
        .sort((a, b) => a.id_time - b.id_time).slice(-72)))
      .catch((e) => setError(e.message));
    api.get("/models/future_forecast")
      .then((r) => setFuture(r.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p>Could not load the future forecast: {error}</p>;
  if (!past.length || !future.length) return <p>Loading...</p>;

  const data = past.map((r) => ({ time: r.timestamp_utc.slice(5, 16), Actual: r.actual / 1e9 }));
  data[data.length - 1].Next = data[data.length - 1].Actual;
  future.filter((r) => r.h === h).forEach((r) =>
    data.push({ time: r.timestamp_utc.slice(5, 16), Next: r.forecast / 1e9 }));

  return (
    <section>
      <h2 className="text-xl font-semibold">What comes next</h2>
      <p>Last 72 hours of data, then the forecast beyond the end of the dataset (UTC).</p>
      <div className="mt-4 flex gap-2">
        {[1, 6, 24].map((x) => (
          <button key={x} onClick={() => setH(x)}
            className={"rounded-lg border px-3 py-1 text-sm " + (h === x ? "border-violet-400 bg-violet-400/20" : "border-white/10")}>
            Next {x} hour{x > 1 ? "s" : ""}
          </button>
        ))}
      </div>
      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="time" stroke="#9ca3af" interval={11} />
            <YAxis stroke="#9ca3af" unit=" GB" width={80} />
            <Tooltip contentStyle={{ background: "#0b1020" }} formatter={(v) => v.toFixed(1) + " GB"} />
            <Legend />
            <Line dataKey="Actual" stroke="#38bdf8" strokeWidth={2} dot={false} />
            <Line dataKey="Next" name="Forecast (future)" stroke="#f59e0b" strokeWidth={3}
              strokeDasharray="6 5" dot={{ r: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm">There are no actual values for these hours yet, so this forecast cannot be checked.</p>
    </section>
  );
}
