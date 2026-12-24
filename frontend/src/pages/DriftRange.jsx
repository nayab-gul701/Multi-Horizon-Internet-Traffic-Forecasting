import { useEffect, useState } from 'react'
import { api } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

const tip = { background: '#0b1020', border: '1px solid #334155' }

export default function DriftRange() {
  const [range, setRange] = useState(null)
  const [terc, setTerc] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/drift/xgb_univariate_range_check')
      .then((r) => setRange(r.data.rows))
      .catch((e) => setError(e.message))
    api.get('/drift/xgb_univariate_exceedance_terciles')
      .then((r) => setTerc(r.data.rows))
      .catch((e) => setError(e.message))
  }, [])

  const rangeData = [1, 6, 24].map((h) => {
    const get = (split, above) =>
      (range || []).find((r) => r.split === split && r.h === h && r.roll168_above_cap === above)
    const pick = (split, above) => {
      const r = get(split, above)
      return r ? r.SMAPE : null
    }
    return {
      horizon: `h=${h}`,
      'Val below cap': pick('validation', false),
      'Val above cap': pick('validation', true),
      'Test below cap': pick('test', false),
      'Test above cap': pick('test', true),
    }
  })

  const tercData = [1, 6, 24].map((h) => {
    const o = { horizon: `h=${h}` }
    ;['low', 'mid', 'high'].forEach((t) => {
      const r = (terc || []).find((x) => x.h === h && x.tercile === t)
      o[t] = r ? r.SMAPE : null
    })
    return o
  })

  return (
    <div>
      <h2 className="mt-10 text-xl font-bold text-violet-300">Range check: is the test level outside the training range?</h2>
      <p className="mt-1 text-sm text-slate-400">
        An origin is "above cap" when its 168 h rolling mean of log10 traffic exceeds the largest value seen at
        training origins (10.913). Univariate XGBoost (P0) SMAPE (%).
      </p>

      {error && <p className="mt-6 text-red-400">Could not load data: {error}</p>}
      {(!range || !terc) && !error && <p className="mt-6 text-slate-400">Loading...</p>}

      {range && (
        <>
          <div className="mt-4 h-80 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rangeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={tip} />
                <Legend />
                <Bar dataKey="Val below cap" fill="#a78bfa" />
                <Bar dataKey="Val above cap" fill="#7c3aed" />
                <Bar dataKey="Test below cap" fill="#fbbf24" />
                <Bar dataKey="Test above cap" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Split</th>
                  <th className="p-3">h</th>
                  <th className="p-3">Above cap</th>
                  <th className="p-3">n</th>
                  <th className="p-3">SMAPE</th>
                  <th className="p-3">Bias %</th>
                </tr>
              </thead>
              <tbody>
                {range.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.split}</td>
                    <td className="p-3">{r.h}</td>
                    <td className="p-3">{r.roll168_above_cap ? 'yes' : 'no'}</td>
                    <td className="p-3">{r.n}</td>
                    <td className="p-3">{r.SMAPE.toFixed(2)}</td>
                    <td className="p-3">{r.bias.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {terc && (
        <>
          <h3 className="mt-8 text-lg font-bold text-violet-300">Error by size of the exceedance (test, above-cap rows)</h3>
          <p className="mt-1 text-sm text-slate-400">
            Above-cap test rows split into three equal-sized groups by how far the rolling mean exceeds the cap.
          </p>
          <div className="mt-4 h-72 rounded-2xl border border-white/10 bg-white/5 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tercData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="horizon" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={tip} />
                <Legend />
                <Bar dataKey="low" name="Low exceedance" fill="#38bdf8" />
                <Bar dataKey="mid" name="Mid exceedance" fill="#a78bfa" />
                <Bar dataKey="high" name="High exceedance" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">h</th>
                  <th className="p-3">Tercile</th>
                  <th className="p-3">n</th>
                  <th className="p-3">Exceedance range</th>
                  <th className="p-3">SMAPE</th>
                  <th className="p-3">Bias %</th>
                </tr>
              </thead>
              <tbody>
                {terc.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="p-3">{r.h}</td>
                    <td className="p-3">{r.tercile}</td>
                    <td className="p-3">{r.n}</td>
                    <td className="p-3">{r.ex_min} to {r.ex_max}</td>
                    <td className="p-3">{r.SMAPE.toFixed(2)}</td>
                    <td className="p-3">{r.bias.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Above-cap test rows have clearly higher error than below-cap rows, but the dose-response is weak: at
            h=24 error rises with the exceedance (32.5, 34.7, 39.2), at h=1 it is not monotone, and even the
            lowest tercile has an h=1 SMAPE of 29.1. In validation, 8.5% of origins were above the cap with normal
            error. Tree extrapolation is therefore at most a partial explanation. The cause is not identified.
          </p>
        </>
      )}
    </div>
  )
}