import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

const COLORS = ['#a78bfa', '#38bdf8', '#34d399', '#fbbf24', '#f87171', '#94a3b8', '#f472b6']
const HORIZONS = [1, 6, 24]
const GROUPS = { all: 'All segments', seg1: 'Segment 1 (no restart)', seg23: 'Segments 2+3 (restart)' }

export default function ModelComparison() {
  const [split, setSplit] = useState('test')
  const [group, setGroup] = useState('all')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    setRows(null)
    setError(null)
    const params = { split }
    if (split === 'test') params.group = group
    api.get('/models/comparison', { params })
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [split, group])

  const models = rows ? [...new Set(rows.map((r) => r.model))] : []
  const find = (m, h) => (rows || []).find((r) => r.model === m && r.horizon === h)
  const chartData = HORIZONS.map((h) => {
    const o = { horizon: `h=${h}` }
    models.forEach((m) => {
      const r = find(m, h)
      o[m] = r ? Number(r.SMAPE.toFixed(2)) : null
    })
    return o
  })

  const btn = (active) =>
    'rounded-lg px-3 py-1 text-sm ' + (active ? 'bg-violet-500/30 text-violet-200' : 'bg-white/5 text-slate-300')

  return (
    <div>
      <h1 className="text-2xl font-bold text-violet-400">Model Comparison</h1>
      <p className="mt-1 text-sm text-slate-400">
        SMAPE (%) in original bytes. Models were selected on validation only. The final comparison on the test split was made in notebook 08. The split was reused in later exploratory analyses, so it is no longer a clean holdout.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className={btn(split === 'validation')} onClick={() => setSplit('validation')}>Validation</button>
        <button className={btn(split === 'test')} onClick={() => setSplit('test')}>Test</button>
        {split === 'test' &&
          Object.entries(GROUPS).map(([k, label]) => (
            <button key={k} className={btn(group === k)} onClick={() => setGroup(k)}>{label}</button>
          ))}
      </div>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && rows.length === 0 && <p className="mt-6 text-slate-400">No rows returned for this selection.</p>}

      {rows && rows.length > 0 && (
        <>
          <div className="mt-6 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: '#0b1020', border: '1px solid #334155' }} />
                <Legend />
                {models.map((m, i) => (
                  <Bar key={m} dataKey={m} fill={COLORS[i % COLORS.length]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Model</th>
                  {HORIZONS.map((h) => (
                    <th key={h} className="p-3">SMAPE h={h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {models.map((m) => (
                  <tr key={m} className="border-t border-white/10">
                    <td className="p-3">{m}</td>
                    {HORIZONS.map((h) => {
                      const r = find(m, h)
                      return <td key={h} className="p-3">{r ? r.SMAPE.toFixed(2) : '-'}</td>
                    })}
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
