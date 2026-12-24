import FutureForecast from './pages/FutureForecast.jsx'
import Replay from './pages/Replay.jsx'
import Home from './pages/Home.jsx'
import { useEffect } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import EdaOverview from './pages/EdaOverview.jsx'
import EdaSuitability from './pages/EdaSuitability.jsx'
import EdaGaps from './pages/EdaGaps.jsx'
import EdaSegments from './pages/EdaSegments.jsx'
import EdaOutliers from './pages/EdaOutliers.jsx'
import EdaHourly from './pages/EdaHourly.jsx'
import EdaWeekday from './pages/EdaWeekday.jsx'
import EdaDaytype from './pages/EdaDaytype.jsx'
import EdaMonthly from './pages/EdaMonthly.jsx'
import EdaAcademic from './pages/EdaAcademic.jsx'
import EdaLagCorr from './pages/EdaLagCorr.jsx'
import EdaCorrMatrix from './pages/EdaCorrMatrix.jsx'
import PrepSplits from './pages/PrepSplits.jsx'
import PrepGaps from './pages/PrepGaps.jsx'
import AnalysisSummary from './pages/AnalysisSummary.jsx'
import AnalysisTests from './pages/AnalysisTests.jsx'
import AnalysisCharts from './pages/AnalysisCharts.jsx'
import ModelComparison from './pages/ModelComparison.jsx'
import Multivariate from './pages/Multivariate.jsx'
import Drift from './pages/Drift.jsx'
import DriftRetrainChunks from './pages/DriftRetrainChunks.jsx'
import DriftLevel from './pages/DriftLevel.jsx'
import DriftRange from './pages/DriftRange.jsx'
import DriftVariability from './pages/DriftVariability.jsx'
import Capacity from './pages/Capacity.jsx'
import CapacityPeakShare from './pages/CapacityPeakShare.jsx'
import CapacityPeakHour from './pages/CapacityPeakHour.jsx'
import CapacityPeakDow from './pages/CapacityPeakDow.jsx'
import CapacityPeaks from './pages/CapacityPeaks.jsx'
import CapacityBenchmark from './pages/CapacityBenchmark.jsx'
import CapacityAdaptive from './pages/CapacityAdaptive.jsx'
import CapacityChunks from './pages/CapacityChunks.jsx'
import ForecastActual from './pages/ForecastActual.jsx'

const PAGES = [
  { path: '/data', label: 'Data and EDA' },
  { path: '/preprocessing', label: 'Preprocessing' },
  { path: '/analysis', label: 'Time Series Analysis' },
  { path: '/models', label: 'Model Comparison' },
  { path: '/multivariate', label: 'Univariate vs Multivariate' },
  { path: '/drift', label: 'Drift and Retraining' },
  { path: '/capacity', label: 'Capacity and Peaks' },
  { path: '/forecast', label: 'Forecast vs Actual' },
  { path: '/replay', label: 'Live Replay' },
]

export default function App() {
  // start every page at the top
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo({ top: 0, behavior: 'instant' }), [pathname])

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r border-white/10 bg-white/5 p-4">
        <div className="mb-6 text-lg font-bold text-violet-400"><NavLink to="/">Multi-Horizon Traffic Forecasting</NavLink></div>
        <nav className="flex flex-col gap-1">
          {PAGES.map((p) => (
            <NavLink
              key={p.path}
              to={p.path}
              className={({ isActive }) =>
                'rounded-lg px-3 py-2 text-sm ' +
                (isActive ? 'bg-violet-500/20 text-violet-300' : 'text-slate-300 hover:bg-white/5')
              }
            >
              {p.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/data"
            element={
              <>
                <EdaOverview />
                <EdaSuitability />
                <EdaGaps />
                <EdaSegments />
                <EdaOutliers />
                <EdaHourly />
                <EdaWeekday />
                <EdaDaytype />
                <EdaMonthly />
                <EdaAcademic />
                <EdaLagCorr />
                <EdaCorrMatrix />
              </>
            }
          />
          <Route
            path="/preprocessing"
            element={
              <>
                <PrepSplits />
                <PrepGaps />
              </>
            }
          />
          <Route
            path="/analysis"
            element={
              <>
                <AnalysisSummary />
                <AnalysisTests />
                <AnalysisCharts />
              </>
            }
          />
          <Route path="/models" element={<ModelComparison />} />
          <Route path="/multivariate" element={<Multivariate />} />
          <Route
            path="/drift"
            element={
              <>
                <Drift />
                <DriftRetrainChunks />
                <DriftLevel />
                <DriftRange />
                <DriftVariability />
              </>
            }
          />
          <Route
            path="/capacity"
            element={
              <>
                <Capacity />
                <CapacityPeakShare />
                <CapacityPeakHour />
                <CapacityPeakDow />
                <CapacityPeaks />
                <CapacityBenchmark />
                <CapacityAdaptive />
                <CapacityChunks />
              </>
            }
          />
          <Route path="/forecast" element={<><ForecastActual /><div className="h-6" /><FutureForecast /></>} />
        <Route path="/replay" element={<Replay />} /></Routes>
      </main>
    </div>
  )
}



