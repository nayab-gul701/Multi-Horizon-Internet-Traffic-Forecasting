import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

export default function Multivariate() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/models/multivariate_validation_results')
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const chartData = (rows || []).map((r) => ({
    horizon: `h=${r.horizon}`,
    Univariate: r.SMAPE_uni,
    Multivariate: r.SMAPE_multi,
  }))
  const ruleFailed = rows && rows.every((r) => r.rule_multi_better_all_h === false)

  return (
    <div>
      <h1 className="text-2xl font-bold text-violet-400">Univariate vs Multivariate (XGBoost)</h1>
      <p className="mt-1 text-sm text-slate-400">
        Validation SMAPE (%). Univariate: 16 features. Multivariate: the same 16 plus lagged values and 24 h means
        of 17 cleaned predictors (50 features). Same hyperparameters.
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && (
        <>
          {ruleFailed && (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
              Pre-set rule (multivariate lower SMAPE at all three horizons) FAILED. Univariate XGBoost stays the
              selected model. The explanation (extra features add noise or are redundant) is an untested
              hypothesis, and seed sensitivity was not evaluated.
            </div>
          )}

          <div className="mt-6 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: '#0b1020', border: '1px solid #334155' }} />
                <Legend />
                <Bar dataKey="Univariate" fill="#a78bfa" />
                <Bar dataKey="Multivariate" fill="#38bdf8" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Horizon</th>
                  <th className="p-3">n</th>
                  <th className="p-3">SMAPE univariate</th>
                  <th className="p-3">SMAPE multivariate</th>
                  <th className="p-3">Difference (multi - uni)</th>
                  <th className="p-3">Bias % (multivariate)</th>
                  <th className="p-3">Rule met</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.horizon} className="border-t border-white/10">
                    <td className="p-3">h={r.horizon}</td>
                    <td className="p-3">{r.n}</td>
                    <td className="p-3">{r.SMAPE_uni.toFixed(2)}</td>
                    <td className="p-3">{r.SMAPE_multi.toFixed(2)}</td>
                    <td className="p-3">{r.diff.toFixed(2)}</td>
                    <td className="p-3">{r.bias_pct.toFixed(2)}</td>
                    <td className="p-3">{r.rule_multi_better_all_h ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}