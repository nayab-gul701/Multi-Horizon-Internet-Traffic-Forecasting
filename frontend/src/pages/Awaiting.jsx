export default function Awaiting({ title }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
      <h1 className="text-2xl font-bold text-violet-400">{title}</h1>
      <p className="mt-2 text-slate-400">Awaiting validated experiment.</p>
    </div>
  )
}