import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api } from "../api";

const DOC = "#a78bfa";
const UNDOC = "#f59e0b";

const when = (s) => (typeof s === "string" ? s.slice(0, 16) : "n/a");
const outage = (v) =>
  typeof v === "number" && Number.isFinite(v) ? String(Math.round(v)) : "none";
const isDoc = (t) => String(t).startsWith("documented");

function Card({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-xs uppercase tracking-wide text-gray-400">{label}</div>
      <div className="mt-1 text-xl font-semibold text-violet-300">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}

function GapTip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const g = payload[0].payload;
  return (
    <div
      style={{ background: "#0b1020", border: "1px solid #ffffff20", padding: 8, fontSize: 12 }}
    >
      <div>Gap {g.gap}</div>
      <div>
        {g.start} to {g.end} UTC
      </div>
      <div>{g.hours} hours</div>
      <div>{g.type}</div>
    </div>
  );
}

export default function EdaGaps() {
  const [rows, setRows] = useState([]);
  const [summaryMissing, setSummaryMissing] = useState(null);
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/eda/json/eda_summary")
      .then((res) => {
        const d = res.data.data;
        setSummaryMissing(d.missing_hours);
        setInstitution(d.selected_institution);
        return api.get("/eda/gap_table", { params: { institution: d.selected_institution } });
      })
      .then((res) => setRows(res.data.rows))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200 mt-6">
        Could not load the gap table: {error}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="text-gray-400 mt-6">Loading...</p>;
  }

  const sorted = [...rows].sort((a, b) => (a.start_utc < b.start_utc ? -1 : 1));
  const total = sorted.reduce((s, r) => s + r.hours, 0);
  const docRows = sorted.filter((r) => isDoc(r.gap_type));
  const undocRows = sorted.filter((r) => !isDoc(r.gap_type));
  const sumH = (arr) => arr.reduce((s, r) => s + r.hours, 0);
  const longest = sorted.reduce((a, b) => (b.hours > a.hours ? b : a));

  const check =
    summaryMissing === null
      ? ""
      : total === summaryMissing
      ? `The gap hours add up to ${total}, which matches the missing hours in the dataset summary.`
      : `The gap hours add up to ${total}, which does NOT match the ${summaryMissing} missing hours in the dataset summary.`;

  const chartData = sorted.map((r) => ({
    gap: "#" + r.gap_id,
    start: when(r.start_utc),
    end: when(r.end_utc),
    hours: r.hours,
    type: r.gap_type,
    doc: isDoc(r.gap_type),
  }));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 mt-6">
      <h2 className="text-xl font-semibold text-violet-400">
        Gaps in the hourly timeline
      </h2>
      <p className="mt-1 text-sm text-gray-400">
        Missing hourly slots for {institution}, in time order. {check}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Gaps" value={sorted.length} sub={total + " missing hours"} />
        <Card
          label="Longest gap"
          value={longest.hours + " hours"}
          sub={when(longest.start_utc) + " to " + when(longest.end_utc) + " UTC"}
        />
        <Card
          label="Documented outages"
          value={docRows.length}
          sub={sumH(docRows) + " hours"}
        />
        <Card
          label="Short undocumented gaps"
          value={undocRows.length}
          sub={sumH(undocRows) + " hours"}
        />
      </div>

      <div className="mt-4 flex gap-4 text-xs text-gray-300">
        <span>
          <span style={{ background: DOC }} className="mr-1 inline-block h-3 w-3 rounded-sm" />
          documented outage
        </span>
        <span>
          <span style={{ background: UNDOC }} className="mr-1 inline-block h-3 w-3 rounded-sm" />
          short undocumented gap
        </span>
      </div>

      <div className="mt-2 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
            <XAxis dataKey="gap" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" unit=" h" />
            <Tooltip content={<GapTip />} />
            <Bar dataKey="hours">
              {chartData.map((g, i) => (
                <Cell key={i} fill={g.doc ? DOC : UNDOC} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="py-2 pr-4">Gap</th>
              <th className="py-2 pr-4">Start (UTC)</th>
              <th className="py-2 pr-4">End (UTC)</th>
              <th className="py-2 pr-4">Hours</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Outage id</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.gap_id} className="border-t border-white/10">
                <td className="py-2 pr-4">{r.gap_id}</td>
                <td className="py-2 pr-4">{when(r.start_utc)}</td>
                <td className="py-2 pr-4">{when(r.end_utc)}</td>
                <td className="py-2 pr-4">{r.hours}</td>
                <td className="py-2 pr-4">{r.gap_type}</td>
                <td className="py-2 pr-4">{outage(r.outage_id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Hours is the number of missing hourly slots in the gap. Gap type and
        outage id are taken from the file as given; the gaps with outage id none
        are labelled short undocumented gaps in the file. The chart uses a linear
        axis, so one-hour gaps are barely visible; use the table. How the gaps
        were handled for modelling is described in preprocessing, which is not on
        this page yet.
      </p>
    </section>
  );
}