import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

const tip = { background: '#0b1020', border: '1px solid #334155' }

export default function CapacityPeaks() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/capacity/xgb_univariate_peak_accuracy')
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const get = (split, h) => (rows || []).find((r) => r.split === split && r.h === h)
  const chartData = [1, 6, 24].map((h) => ({
    horizon: `h=${h}`,
    'Recall (validation)': get('validation', h)?.recall_pct ?? null,
    'Recall (test)': get('test', h)?.recall_pct ?? null,
    'Precision (validation)': get('validation', h)?.precision_pct ?? null,
    'Precision (test)': get('test', h)?.precision_pct ?? null,
  }))

  return (
    <div>
      <h2 className="mt-10 text-xl font-bold text-violet-300">Peak detection by the forecast (univariate XGBoost, P0)</h2>
      <p className="mt-1 text-sm text-slate-400">
        A peak hour is an hour whose actual traffic is above 1.2767e11 bytes/hour (training 95th percentile).
        Recall: share of actual peak hours that the forecast also put above the threshold. Precision: share of
        forecast peaks that were real peaks.
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && (
        <>
          <div className="mt-4 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip contentStyle={tip} />
                <Legend />
                <Bar dataKey="Recall (validation)" fill="#a78bfa" />
                <Bar dataKey="Recall (test)" fill="#f87171" />
                <Bar dataKey="Precision (validation)" fill="#38bdf8" />
                <Bar dataKey="Precision (test)" fill="#fbbf24" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Split</th>
                  <th className="p-3">h</th>
                  <th className="p-3">Actual peaks</th>
                  <th className="p-3">Forecast peaks</th>
                  <th className="p-3">Recall %</th>
                  <th className="p-3">Precision %</th>
                  <th className="p-3">Bias % at peaks</th>
                  <th className="p-3">Peaks under-forecast %</th>
                  <th className="p-3">Bias % non-peak</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.split}</td>
                    <td className="p-3">{r.h}</td>
                    <td className="p-3">{r.n_peak}</td>
                    <td className="p-3">{r.n_pred_peak}</td>
                    <td className="p-3">{r.recall_pct.toFixed(1)}</td>
                    <td className="p-3">{r.precision_pct.toFixed(1)}</td>
                    <td className="p-3">{r.bias_peak_pct.toFixed(2)}</td>
                    <td className="p-3">{r.under_share_pct.toFixed(1)}</td>
                    <td className="p-3">{r.bias_nonpeak_pct.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Between 84% and 99% of actual peak hours were under-forecast, and recall falls sharply from h=1 to h=6
            and h=24 (test: 43.2%, 12.5%, 11.2%). Caution: selecting hours by their actual value produces a
            negative bias and lower recall even for a fair model, so these numbers alone do not show a model
            weakness. The comparison with the benchmark models is needed to judge it.
          </p>
        </>
      )}
    </div>
  )
}