import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer, ReferenceLine } from 'recharts'

const tip = { background: '#0b1020', border: '1px solid #334155' }

export default function Capacity() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/capacity/safety_margin_xgb_p0')
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const get = (split, h) => (rows || []).find((r) => r.split === split && r.h === h)
  const testRows = (rows || []).filter((r) => r.split === 'test')
  const ruleFailed = testRows.length > 0 && testRows.every((r) => r.coverage_ge_90 === false)

  const chartData = [1, 6, 24].map((h) => ({
    horizon: `h=${h}`,
    'Validation (calibration)': get('validation', h)?.coverage_pct ?? null,
    'Test': get('test', h)?.coverage_pct ?? null,
    'Validation peak hours': get('validation', h)?.coverage_peak_pct ?? null,
    'Test peak hours': get('test', h)?.coverage_peak_pct ?? null,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-violet-400">Capacity and Peaks</h1>
      <h2 className="mt-4 text-xl font-bold text-violet-300">Fixed safety margin (univariate XGBoost, P0)</h2>
      <p className="mt-1 text-sm text-slate-400">
        Planned capacity = m_h x forecast, where m_h is the 95th percentile of actual / forecast on the
        validation split. Coverage is the share of hours where actual traffic stayed at or below that capacity.
        Peak hours are hours above the training 95th percentile (1.2767e11 bytes/hour), counted among the
        evaluated targets.
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && (
        <>
          {ruleFailed && (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
              Pre-set rule (test coverage of at least 90%) FAILED at all three horizons (86.1%, 86.3%, 86.1%).
              The validation coverage of 95% is 95% by construction, because the margin was fitted on
              validation. Coverage in test peak hours was only about 50%. The test split is no longer a clean
              holdout.
            </div>
          )}

          <div className="mt-6 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip contentStyle={tip} />
                <Legend />
                <ReferenceLine y={90} stroke="#fbbf24" strokeDasharray="4 4" label={{ value: '90% rule', fill: '#fbbf24', position: 'insideTopRight' }} />
                <Bar dataKey="Validation (calibration)" fill="#a78bfa" />
                <Bar dataKey="Test" fill="#f87171" />
                <Bar dataKey="Validation peak hours" fill="#7c3aed" />
                <Bar dataKey="Test peak hours" fill="#fbbf24" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Split</th>
                  <th className="p-3">h</th>
                  <th className="p-3">m_h</th>
                  <th className="p-3">n</th>
                  <th className="p-3">Coverage %</th>
                  <th className="p-3">Peak hours (n)</th>
                  <th className="p-3">Peak coverage %</th>
                  <th className="p-3">Median capacity / actual</th>
                  <th className="p-3">Coverage at least 90%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.split}</td>
                    <td className="p-3">{r.h}</td>
                    <td className="p-3">{r.m_h.toFixed(3)}</td>
                    <td className="p-3">{r.n}</td>
                    <td className="p-3">{r.coverage_pct.toFixed(1)}</td>
                    <td className="p-3">{r.n_peak}</td>
                    <td className="p-3">{r.coverage_peak_pct.toFixed(1)}</td>
                    <td className="p-3">{r.median_cap_over_actual.toFixed(2)}</td>
                    <td className="p-3">{r.coverage_ge_90 ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            A margin calibrated on validation did not carry over to test: test traffic had far more peak hours
            (19.4% of valid-target hours versus 9.3% in validation and 5.0% in training), and the model
            under-forecast most of them. No margin policy is adopted. Why the margin failed is not tested here.
          </p>
        </>
      )}
    </div>
  )
}