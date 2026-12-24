import { useEffect, useState } from "react";
import { api } from "../api";

export default function HeroWave() {
  const [week, setWeek] = useState([]);

  useEffect(() => {
    api.get("/models/forecast_vs_actual")
      .then((res) => setWeek(res.data.rows
        .filter((r) => r.split === "validation" && r.h === 1)
        .sort((a, b) => a.id_time - b.id_time)
        .slice(0, 168)))
      .catch(() => setWeek([]));
  }, []);

  if (week.length === 0) return null;
  const top = Math.max(...week.flatMap((r) => [r.actual, r.forecast]));
  const line = (key) => week
    .map((r, i) => (i / (week.length - 1)) * 1000 + "," + (190 - (r[key] / top) * 180))
    .join(" ");

  return (
    <figure className="wave">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Actual and forecast traffic for one week">
        <polyline className="actual" points={line("actual")} pathLength="1" />
        <polyline className="forecast" points={line("forecast")} pathLength="1" />
      </svg>
      <figcaption>
        <span className="a">Actual traffic</span> <span className="f">XGBoost forecast, 1 hour ahead</span> (one validation week)
      </figcaption>
    </figure>
  );
}
