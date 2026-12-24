import { useEffect, useState } from 'react'
import { api } from '../api'
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

export default function DriftVariability() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/drift/series_variability_by_block')
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const pts = (rows || []).map((r) => ({
    ...r,
    label: (r.split === 'validation' ? 'val' : 'test') + ' S' + r.segment_id + '-B' + r.block,
  }))
  const val = pts.filter((p) => p.split === 'validation')
  const test = pts.filter((p) => p.split === 'test')
  const sorted = [...pts].sort((a, b) => a.sd_d24 - b.sd_d24)

  const tooltip = ({ active, payload }) =>
    active && payload && payload.length ? (
      <div className="rounded-lg border border-slate-600 bg-[#0b1020] p-2 text-xs">
        <div className="font-bold">{payload[0].payload.label}</div>
        <div>sd of d24: {payload[0].payload.sd_d24}</div>
        <div>SMAPE h=1: {payload[0].payload.SMAPE_h1}</div>
      </div>
    ) : null

  return (
    <div>
      <h2 className="mt-10 text-xl font-bold text-violet-300">Series variability and forecast error</h2>
      <p className="mt-1 text-sm text-slate-400">
        d24 is the same-hour day-to-day difference of log10 traffic. Each point is one 30-day block: its
        standard deviation of d24 against the univariate XGBoost SMAPE (%) at h=1.
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && (
        <>
          <div className="mt-4 h-96 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" dataKey="sd_d24" name="sd of d24" stroke="#94a3b8"
                  domain={['auto', 'auto']} label={{ value: 'sd of d24 (log10)', position: 'bottom', fill: '#94a3b8' }} />
                <YAxis type="number" dataKey="SMAPE_h1" name="SMAPE h=1" stroke="#94a3b8"
                  label={{ value: 'SMAPE h=1 (%)', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
                <Tooltip content={tooltip} />
                <Legend verticalAlign="top" />
                <Scatter name="Validation" data={val} fill="#a78bfa" />
                <Scatter name="Test" data={test} fill="#f87171" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Block</th>
                  <th className="p-3">n</th>
                  <th className="p-3">sd of d24</th>
                  <th className="p-3">Mean abs d24</th>
                  <th className="p-3">SMAPE h=1</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.label} className="border-t border-white/10">
                    <td className="p-3">{p.label}</td>
                    <td className="p-3">{p.n}</td>
                    <td className="p-3">{p.sd_d24.toFixed(3)}</td>
                    <td className="p-3">{p.mean_abs_d24.toFixed(3)}</td>
                    <td className="p-3">{p.SMAPE_h1.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Table sorted by sd of d24. SMAPE rises almost monotonically with it across these 12 blocks, with one
            reversal. The three highest-variability blocks are the February to early April 2026 test blocks. This
            is an association over 12 blocks, not a proven cause. Why variability rose then is unknown.
          </p>
        </>
      )}
    </div>
  )
}