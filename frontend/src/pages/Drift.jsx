import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

const tip = { background: '#0b1020', border: '1px solid #334155' }

export default function Drift() {
  const [all, setAll] = useState(null)
  const [blocks, setBlocks] = useState(null)
  const [error, setError] = useState(null)
  const [split, setSplit] = useState('validation')
  const [hz, setHz] = useState(1)

  useEffect(() => {
    api.get('/drift/retraining_summary')
      .then((r) => setAll(r.data.rows))
      .catch((e) => setError(e.message))
    api.get('/drift/xgb_univariate_error_by_block')
      .then((r) => setBlocks(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const rows = (all || []).filter((r) => r.split === split)
  const valRows = (all || []).filter((r) => r.split === 'validation')
  const ruleFailed = valRows.length > 0 && valRows.every((r) => r.rule_P1_better_all_h_on_validation === false)
  const chartData = rows.map((r) => ({ horizon: `h=${r.h}`, 'P0 (train only)': r.SMAPE_P0, 'P1 (refit every 720 h)': r.SMAPE_P1 }))
  const btn = (a) => 'rounded-lg px-3 py-1 text-sm ' + (a ? 'bg-violet-500/30 text-violet-200' : 'bg-white/5 text-slate-300')

  const blockData = (blocks || []).map((r) => {
    const v = r['SMAPE_h' + hz]
    return {
      label: (r.split === 'validation' ? 'val' : 'test') + ' S' + r.segment_id + '-B' + r.block,
      Validation: r.split === 'validation' ? v : null,
      Test: r.split === 'test' ? v : null,
    }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-violet-400">Drift and Retraining</h1>
      <p className="mt-1 text-sm text-slate-400">
        P0: univariate XGBoost fitted on train only. P1: refitted every 720 h on all evaluable targets at least
        24 h before the chunk (expanding window, same hyperparameters). SMAPE (%).
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!all && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {all && (
        <>
          {ruleFailed && (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
              Pre-set rule (P1 lower validation SMAPE at all three horizons) FAILED, so P0 stays the selected
              policy. Retraining every 30 days did not remove the degradation seen in early 2026.
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <button className={btn(split === 'validation')} onClick={() => setSplit('validation')}>Validation</button>
            <button className={btn(split === 'test')} onClick={() => setSplit('test')}>Test (exploratory)</button>
          </div>
          {split === 'test' && (
            <p className="mt-2 text-xs text-slate-400">
              The test split is no longer a clean holdout. This comparison was declared exploratory. The rule
              result above refers to validation only.
            </p>
          )}

          <div className="mt-6 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={tip} />
                <Legend />
                <Bar dataKey="P0 (train only)" fill="#a78bfa" />
                <Bar dataKey="P1 (refit every 720 h)" fill="#38bdf8" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Horizon</th>
                  <th className="p-3">n</th>
                  <th className="p-3">SMAPE P0</th>
                  <th className="p-3">SMAPE P1</th>
                  <th className="p-3">P1 - P0</th>
                  <th className="p-3">Bias % P0</th>
                  <th className="p-3">Bias % P1</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.h} className="border-t border-white/10">
                    <td className="p-3">h={r.h}</td>
                    <td className="p-3">{r.n}</td>
                    <td className="p-3">{r.SMAPE_P0.toFixed(2)}</td>
                    <td className="p-3">{r.SMAPE_P1.toFixed(2)}</td>
                    <td className="p-3">{r.diff_P1_minus_P0.toFixed(2)}</td>
                    <td className="p-3">{r.bias_P0.toFixed(2)}</td>
                    <td className="p-3">{r.bias_P1.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {blocks && (
        <>
          <h2 className="mt-10 text-xl font-bold text-violet-300">Error by 30-day block (P0)</h2>
          <p className="mt-1 text-sm text-slate-400">
            Univariate XGBoost SMAPE (%) per block of up to 720 h. Labels: S = segment, B = block number within
            the segment. Segment 1 block 28 is split between validation (156 rows) and test (563 rows).
          </p>
          <div className="mt-3 flex gap-2">
            {[1, 6, 24].map((h) => (
              <button key={h} className={btn(hz === h)} onClick={() => setHz(h)}>h={h}</button>
            ))}
          </div>

          <div className="mt-4 h-96 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={blockData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="label" stroke="#94a3b8" interval={0} angle={-30} textAnchor="end" height={70} />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={tip} />
                <Legend verticalAlign="top" />
                <Bar dataKey="Validation" stackId="a" fill="#a78bfa" />
                <Bar dataKey="Test" stackId="a" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Split</th>
                  <th className="p-3">Segment</th>
                  <th className="p-3">Block</th>
                  <th className="p-3">n (h=1)</th>
                  <th className="p-3">Mean log10</th>
                  <th className="p-3">SMAPE h={hz}</th>
                  <th className="p-3">Bias % h={hz}</th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.split}</td>
                    <td className="p-3">{r.segment_id}</td>
                    <td className="p-3">{r.block}</td>
                    <td className="p-3">{Math.round(r.n_h1)}</td>
                    <td className="p-3">{r.mean_log10.toFixed(2)}</td>
                    <td className="p-3">{r['SMAPE_h' + hz].toFixed(2)}</td>
                    <td className="p-3">{r['bias_h' + hz].toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Error is concentrated in the first three test blocks (February to early April 2026) and falls again
            afterwards. This shows a temporary degradation. It does not identify its cause: the extrapolation
            check and the day-to-day variability analysis in notebook 10 are associations, not proven causes.
          </p>
        </>
      )}
    </div>
  )
}