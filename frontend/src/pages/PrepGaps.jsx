import { useEffect, useState } from "react";
import { api } from "../api";

const when = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");
const fmt = (v) => (typeof v === "number" ? v.toLocaleString("en-US") : "n/a");
const sum = (arr, k) => arr.reduce((s, r) => s + r[k], 0);

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

export default function PrepGaps() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/preprocessing/json/preprocessing_summary"),
      api.get("/preprocessing/gaps"),
      api.get("/preprocessing/segments"),
      api.get("/eda/segments_selected"),
    ])
      .then(([s, g, p, e]) =>
        setData({
          summary: s.data.data,
          gaps: g.data.rows,
          segs: p.data.rows,
          eda: e.data.rows,
        })
      )
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the gaps and segments: {error}
      </div>
    );
  }
  if (!data) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const { summary } = data;
  const gaps = [...data.gaps].sort((a, b) => a.start_id - b.start_id);
  const segs = [...data.segs].sort((a, b) => a.start_id - b.start_id);
  const eda = [...data.eda].sort((a, b) => a.start_id - b.start_id);

  const short = gaps.filter((g) => g.type === "short");
  const long = gaps.filter((g) => g.type === "long");
  const gapHours = sum(gaps, "hours");
  const shortHours = sum(short, "hours");
  const longHours = sum(long, "hours");
  const idsOk = gaps.every((g) => g.end_id - g.start_id + 1 === g.hours);

  const segHours = sum(segs, "hours");
  const outside = summary.total_hours - segHours;
  const extra = outside - longHours;

  const gapCheck =
    gapHours === summary.missing_hours && shortHours === summary.short_gap_hours_imputed
      ? `The gap hours add up to ${gapHours} and the short-gap hours to ${shortHours}, which match the preprocessing summary.`
      : `The gap hours (${gapHours}) or short-gap hours (${shortHours}) do NOT match the preprocessing summary (${summary.missing_hours} and ${summary.short_gap_hours_imputed}).`;

  const compare = segs.map((s, i) => {
    const e = eda[i];
    return {
      id: Number(s.segment_id),
      start: s.start_utc,
      end: s.end_utc,
      hours: s.hours,
      edaStart: e ? e.start_utc : null,
      edaHours: e ? e.hours : null,
      shift: e ? s.start_id - e.start_id : null,
      diff: e ? s.hours - e.hours : null,
    };
  });

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Gaps and segments used for modelling
      </h2>
      <p className="mt-1 text-sm text-gray-400">{gapCheck}</p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card
          label="Gaps"
          value={gaps.length}
          sub={short.length + " short, " + long.length + " long"}
        />
        <Card label="Short-gap hours" value={shortHours} sub="imputed" />
        <Card label="Long-gap hours" value={longHours} sub="segment breaks" />
        <Card
          label="Hours outside segments"
          value={outside}
          sub={extra + " more than the long gaps (computed)"}
        />
      </div>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">Gaps</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">#</th>
              <th className="py-2 pr-4">Start (UTC)</th>
              <th className="py-2 pr-4">End (UTC)</th>
              <th className="py-2 pr-4">Hours</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Handling</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((g) => (
              <tr key={g.gap_id} className="border-t border-white/10">
                <td className="py-2 pr-4">{g.gap_id}</td>
                <td className="py-2 pr-4">{when(g.start_utc)}</td>
                <td className="py-2 pr-4">{when(g.end_utc)}</td>
                <td className="py-2 pr-4">{g.hours}</td>
                <td className="py-2 pr-4">{g.type}</td>
                <td className="py-2 pr-4">
                  {g.type === "short" ? "imputed" : "break between segments"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-400">
        End id minus start id plus one equals the hours for every gap:{" "}
        {idsOk ? "Yes" : "No"}.
      </p>

      <h3 className="mt-6 text-sm font-semibold text-violet-300">
        Segments: preprocessing compared with the EDA
      </h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Segment</th>
              <th className="py-2 pr-4">Start (UTC)</th>
              <th className="py-2 pr-4">End (UTC)</th>
              <th className="py-2 pr-4">Hours</th>
              <th className="py-2 pr-4">EDA start (UTC)</th>
              <th className="py-2 pr-4">EDA hours</th>
              <th className="py-2 pr-4">Start shift (h)</th>
              <th className="py-2 pr-4">Hours difference</th>
            </tr>
          </thead>
          <tbody>
            {compare.map((c) => (
              <tr key={c.id} className="border-t border-white/10">
                <td className="py-2 pr-4">{c.id}</td>
                <td className="py-2 pr-4">{when(c.start)}</td>
                <td className="py-2 pr-4">{when(c.end)}</td>
                <td className="py-2 pr-4">{fmt(c.hours)}</td>
                <td className="py-2 pr-4">{when(c.edaStart)}</td>
                <td className="py-2 pr-4">{fmt(c.edaHours)}</td>
                <td className="py-2 pr-4">{c.shift === null ? "n/a" : c.shift}</td>
                <td className="py-2 pr-4">{c.diff === null ? "n/a" : c.diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Short gaps are filled inside their segment; long gaps (24 hours or more)
        are not filled and split the series into segments. After each long gap
        the preprocessing segment starts one hour later than the EDA segment, so
        the hours outside the segments exceed the long-gap hours. The reason for
        this is set in the preprocessing notebook and is not stored in these
        files. The shift and difference columns are computed on this page. Three
        of the one-hour gaps fall at 00:00 UTC on the last Sunday of October, the
        night European summer time ends; their cause is not checked here.
      </p>
    </section>
  );
}