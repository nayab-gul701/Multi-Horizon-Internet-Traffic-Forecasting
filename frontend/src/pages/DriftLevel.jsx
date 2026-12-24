import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'

const tip = { background: '#0b1020', border: '1px solid #334155' }
const COLOR = { Train: '#64748b', Validation: '#a78bfa', Test: '#f87171' }

function majority(r) {
  if (r.test >= 0.5) return 'Test'
  if (r.val >= 0.5) return 'Validation'
  return 'Train'
}

export default function DriftLevel() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/drift/level_blocks_720h')
      .then((r) => setRows(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const data = (rows || []).map((r) => ({
    label: r.start,
    level: r.mean_log10,
    group: majority(r),
  }))
  const mixed = (rows || []).filter((r) => (r.train > 0 && r.train < 1) || (r.val > 0 && r.val < 1))

  return (
    <div>
      <h2 className="mt-10 text-xl font-bold text-violet-300">Traffic level by 30-day block</h2>
      <p className="mt-1 text-sm text-slate-400">
        Mean log10(n_bytes) per block of up to 720 h, labelled by block start date. Colour shows the split that
        holds most of the block.
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {!rows && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {rows && (
        <>
          <div className="mt-3 flex gap-4 text-xs text-slate-300">
            {Object.entries(COLOR).map(([k, c]) => (
              <span key={k} className="flex items-center gap-1">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: c }} />
                {k}
              </span>
            ))}
          </div>

          <div className="mt-3 h-96 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="label" stroke="#94a3b8" interval={2} angle={-35} textAnchor="end" height={70} />
                <YAxis stroke="#94a3b8" domain={[10.4, 11]} allowDataOverflow={true} />
                <Tooltip contentStyle={tip} />
                <Bar dataKey="level" name="Mean log10">
                  {data.map((d, i) => (
                    <Cell key={i} fill={COLOR[d.group]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            The y-axis starts at 10.4, not at zero, to make level differences visible. Blocks that straddle two
            splits ({mixed.length} here) are coloured by the larger share. Train blocks range from 10.497 to 10.875
            and validation blocks from 10.76 to 10.84. The level rises above the train maximum only from late
            January 2026 and falls again from April 2026, so the test period is a high-level period, not a
            permanent step. The summer dips in 2024 and 2025 are a hypothesis from two cycles only.
          </p>

          <div className="mt-6 max-h-96 overflow-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[#0b1020] text-slate-400">
                <tr>
                  <th className="p-3">Start</th>
                  <th className="p-3">Segment</th>
                  <th className="p-3">Block</th>
                  <th className="p-3">Hours</th>
                  <th className="p-3">Mean log10</th>
                  <th className="p-3">Train / Val / Test share</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.start}</td>
                    <td className="p-3">{r.segment_id}</td>
                    <td className="p-3">{r.block}</td>
                    <td className="p-3">{r.hours}</td>
                    <td className="p-3">{r.mean_log10.toFixed(3)}</td>
                    <td className="p-3">{r.train} / {r.val} / {r.test}</td>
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