import HeroWave from "./HeroWave.jsx";
import { Link } from "react-router-dom";

// test SMAPE (%), all segments: [horizon, XGBoost, naive baseline]
const results = [
  ["1 hour ahead", 22.31, 29.48],
  ["6 hours ahead", 28.61, 60.66],
  ["24 hours ahead", 27.37, 33.18],
];

const pages = [
  ["/data", "\u{1F4CA}", "Data and EDA", "Patterns in the traffic"],
  ["/preprocessing", "\u{1F9F9}", "Preprocessing", "Gaps, segments and splits"],
  ["/analysis", "\u{1F4C8}", "Time Series Analysis", "Tests and decomposition"],
  ["/models", "\u{1F3C6}", "Model Comparison", "Which model did best"],
  ["/multivariate", "\u{1F500}", "Univariate vs Multivariate", "Do extra features help"],
  ["/drift", "\u{1F504}", "Drift and Retraining", "How the traffic changes"],
  ["/capacity", "\u26A1", "Capacity and Peaks", "Planning for busy hours"],
  ["/forecast", "\u{1F52E}", "Forecast vs Actual", "Predictions hour by hour"],
  ["/replay", "\u25B6\uFE0F", "Live Replay", "Watch the forecast play out"],
];

const findings = [
  ["/models", "Best model", "Univariate XGBoost had the lowest test SMAPE at 1, 6 and 24 hours."],
  ["/multivariate", "Extra features", "They did not pass our pre-set rule, so the simpler model stays."],
  ["/drift", "Retraining", "Refitting every 30 days did not remove the drop seen in early 2026."],
  ["/capacity", "Capacity planning", "The safety margin fell short of 90% coverage on test data."],
];

export default function Home() {
  return (
    <div>
      <div className="hero">
        <h1>Multi-Horizon Traffic Forecasting</h1>
        <p>Looking 1, 6 and 24 hours ahead with XGBoost, compared against classical models.</p>
        <HeroWave /><Link to="/forecast" className="cta">See the forecasts</Link>
      </div>
      <h2 className="home-heading">XGBoost against the naive baseline</h2>
      <p className="home-note">Test error (SMAPE), lower is better. Timeline: 23,902 hours.</p>
      <div className="scores">
        {results.map(([horizon, xgb, naive]) => (
          <div key={horizon} className="score">
            <span>{horizon}</span>
            <b>{xgb}%</b>
            {[["XGBoost", xgb], ["Naive", naive]].map(([name, value]) => (
              <div key={name} className="bar">
                <small>{name}</small>
                <i style={{ width: `${(value / 61) * 100}%` }} />
                <small>{value}</small>
              </div>
            ))}
          </div>
        ))}
      </div>
      <h2 className="home-heading">What we found</h2>
      <div className="findings">
        {findings.map(([to, title, text]) => (
          <Link key={to} to={to} className="finding">
            <b>{title}</b><span>{text}</span>
          </Link>
        ))}
      </div>
      <h2 className="home-heading">Explore the project</h2>
      <div className="tiles">
        {pages.map(([to, icon, title, text]) => (
          <Link key={to} to={to} className="tile">
            <i>{icon}</i><b>{title}</b><span>{text}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}


