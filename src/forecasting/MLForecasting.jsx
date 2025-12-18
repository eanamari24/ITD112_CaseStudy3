// src/pages/MLForecasting.jsx
import React, { useEffect, useMemo, useState } from "react";
import * as tf from "@tensorflow/tfjs";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { getEmigrants } from "../services/emigrantsService";
import { trainSexModel } from "../ml/trainSexModel";

const MODEL_PATH = "/ml-model/sex/model.json";
const SCALER_PATH = "/ml-model/sex/scaler.json";
const METRICS_PATH = "/ml-model/sex/metrics.json";
const TEST_RESULTS_PATH = "/ml-model/sex/test_results.json";

const MLForecasting = () => {
  const [dataset] = useState("sex");
  const [series, setSeries] = useState("total");
  const [yearsToForecast, setYearsToForecast] = useState(10);

  const [rawData, setRawData] = useState([]);
  const [forecastResult, setForecastResult] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [testResults, setTestResults] = useState([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isForecasting, setIsForecasting] = useState(false);
  const [error, setError] = useState("");

  // ======================================================
  // LOAD CLEANED SEX DATASET
  // ======================================================
  useEffect(() => {
    const loadData = async () => {
      setIsLoadingData(true);
      setError("");

      try {
        const rows = await getEmigrants("sexData");

        const cleaned = rows
          .map((r) => ({
            year: Number(r.year),
            male: Number(r.male) || 0,
            female: Number(r.female) || 0,
            total: Number(r.total) || 0,
          }))
          .filter((r) => !Number.isNaN(r.year))
          .sort((a, b) => a.year - b.year);

        setRawData(cleaned);
      } catch (err) {
        console.error(err);
        setError("Failed to load Sex dataset.");
      } finally {
        setIsLoadingData(false);
      }
    };

    loadData();
  }, []);

  // ======================================================
  // LOAD METRICS + TEST RESULTS
  // ======================================================
  useEffect(() => {
    fetch(METRICS_PATH)
      .then((r) => r.json())
      .then(setMetrics)
      .catch(() => {});

    fetch(TEST_RESULTS_PATH)
      .then((r) => r.json())
      .then(setTestResults)
      .catch(() => {});
  }, []);

  // ======================================================
  // FORECASTING — MULTIVARIATE VERSION
  // ======================================================
  const handleForecast = async () => {
    if (!rawData.length) {
      setError("No historical data available.");
      return;
    }

    setIsForecasting(true);
    setError("");

    try {
      const model = await tf.loadLayersModel(MODEL_PATH);

      // load scaler containing mins & maxs
      const scaler = await fetch(SCALER_PATH).then((res) => res.json());
      const { mins, maxs, lookback } = scaler;

      // Normalizer
      const norm = (v, key) => {
        return (v - mins[key]) / ((maxs[key] - mins[key]) || 1);
      };

      // Build initial LSTM window
      let window = [];
      for (let i = rawData.length - lookback; i < rawData.length; i++) {
        window.push([
          norm(rawData[i].male, "male"),
          norm(rawData[i].female, "female"),
          norm(rawData[i].total, "total"),
        ]);
      }

      const lastYear = rawData[rawData.length - 1].year;
      const points = [];

      // Forecast future steps
      for (let step = 1; step <= Number(yearsToForecast); step++) {
        const input = tf.tensor3d([window]); // SHAPE FIX: [1, lookback, 3]

        const pred = model.predict(input);
        const arr = await pred.array();
        const predNorm = arr[0][0];

        const predValue =
          predNorm * (maxs[series] - mins[series]) + mins[series];

        points.push({
          year: lastYear + step,
          value: predValue < 0 ? 0 : predValue,
        });

        // update window with predicted values (only for selected series)
        const lastRow = window[window.length - 1];

        const nextFeatures = [
          series === "male" ? norm(predValue, "male") : lastRow[0],
          series === "female" ? norm(predValue, "female") : lastRow[1],
          series === "total" ? norm(predValue, "total") : lastRow[2],
        ];

        window.shift();
        window.push(nextFeatures);

        input.dispose();
        pred.dispose();
      }

      setForecastResult({ points });
    } catch (err) {
      console.error(err);
      setError("Model or scaler failed to load. Ensure files exist.");
    } finally {
      setIsForecasting(false);
    }
  };

  // ======================================================
  // BUILD CHART DATA
  // ======================================================
  const chartData = useMemo(() => {
    if (!rawData.length) return [];

    const hist = rawData.map((row) => ({
      year: row.year,
      actual:
        series === "male"
          ? row.male
          : series === "female"
          ? row.female
          : row.total,
      forecast: null,
    }));

    if (!forecastResult?.points) return hist;

    const forecastRows = forecastResult.points.map((p) => ({
      year: p.year,
      actual: null,
      forecast: p.value,
    }));

    return [...hist, ...forecastRows];
  }, [rawData, forecastResult, series]);

  // ======================================================
  // ANALYTICS SUMMARY
  // ======================================================
  const analytics = useMemo(() => {
    if (!forecastResult?.points?.length) return null;

    const values = forecastResult.points.map((p) => p.value);
    const years = forecastResult.points.map((p) => p.year);

    const total = values.reduce((a, b) => a + b, 0);
    const average = total / values.length;

    const highestValue = Math.max(...values);
    const lowestValue = Math.min(...values);

    const highestYear = years[values.indexOf(highestValue)];
    const lowestYear = years[values.indexOf(lowestValue)];

    let trend = "Stable / Volatile";
    if (values[values.length - 1] > values[0] * 1.1) trend = "Increasing Trend";
    else if (values[values.length - 1] < values[0] * 0.9) trend = "Decreasing Trend";

    return {
      total,
      average,
      highestValue,
      highestYear,
      lowestValue,
      lowestYear,
      trend,
    };
  }, [forecastResult]);

  // ======================================================
  // UI
  // ======================================================
  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>ML Forecasting – Population by Gender</h1>

        <button
          onClick={() => trainSexModel(rawData, series)}
          style={{
            padding: "0.5rem 1rem",
            marginRight: "1rem",
            background: "#3b82f6",
            color: "white",
            borderRadius: "8px",
            border: "none",
            cursor: "pointer",
          }}
        >
          Train & Export Model
        </button>

        <div className="dataset-selector">
          <label>Dataset:</label>
          <select value={dataset} disabled>
            <option value="sex">Sex (Population by Gender)</option>
          </select>

          <label>Series:</label>
          <select value={series} onChange={(e) => setSeries(e.target.value)}>
            <option value="total">Total</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          <label>Years to Forecast:</label>
          <input
            type="number"
            min={1}
            max={10}
            value={yearsToForecast}
            onChange={(e) => setYearsToForecast(e.target.value)}
          />
        </div>
      </div>

      {/* METRIC CARDS */}
      {metrics && (
        <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
          <MetricCard label="MAE" value={metrics.mae.toFixed(2)} />
          <MetricCard label="RMSE" value={metrics.rmse.toFixed(2)} />
          <MetricCard label="MAPE" value={metrics.mape.toFixed(2) + "%"} />
          <MetricCard label="R²" value={metrics.r2.toFixed(4)} />
          <MetricCard label="Accuracy" value={metrics.accuracy.toFixed(2) + "%"} />
        </div>
      )}

      {/* CHART */}
      {rawData.length > 0 && (
        <div style={{ marginTop: "1.5rem" }}>
          <ResponsiveContainer width="100%" height={450}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="actual" name="Actual" dot={{ r: 3 }} />
              <Line
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke="#1d4ed8"
                strokeDasharray="5 5"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>

          <button
            onClick={handleForecast}
            disabled={isForecasting}
            style={{
              marginTop: "1.2rem",
              padding: "0.75rem 1rem",
              width: "100%",
            }}
          >
            {isForecasting ? "Generating forecast..." : "Generate Forecast"}
          </button>
        </div>
      )}

      {/* FORECAST SUMMARY TABLE */}
      {forecastResult?.points?.length > 0 && (
        <div
          style={{
            marginTop: "2rem",
            padding: "1rem",
            background: "white",
            borderRadius: "12px",
          }}
        >
          <h3>Forecast Summary (Next {yearsToForecast} Years)</h3>

          <table
            style={{
              width: "100%",
              marginTop: "1rem",
              borderCollapse: "collapse",
            }}
          >
            <thead>
              <tr style={{ background: "#f3f4f6" }}>
                <th>Year</th>
                <th>Predicted</th>
              </tr>
            </thead>

            <tbody>
              {forecastResult.points.map((p) => (
                <tr key={p.year}>
                  <td>{p.year}</td>
                  <td>{Math.round(p.value).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ANALYTICS SUMMARY */}
      {analytics && (
        <div
          style={{
            marginTop: "2rem",
            padding: "1.5rem",
            background: "#eef2ff",
            borderRadius: "12px",
          }}
        >
          <h3>Forecast Analytics Summary</h3>

          <ul style={{ marginTop: "1rem", lineHeight: "1.8" }}>
            <li>
              <strong>Total Forecasted:</strong>{" "}
              {analytics.total.toLocaleString()}
            </li>
            <li>
              <strong>Average Per Year:</strong>{" "}
              {analytics.average.toLocaleString()}
            </li>
            <li>
              <strong>Highest Predicted Year:</strong>{" "}
              {analytics.highestYear} (
              {analytics.highestValue.toLocaleString()})
            </li>
            <li>
              <strong>Lowest Predicted Year:</strong>{" "}
              {analytics.lowestYear} (
              {analytics.lowestValue.toLocaleString()})
            </li>
            <li>
              <strong>Trend Classification:</strong> {analytics.trend}
            </li>
          </ul>
        </div>
      )}

      {/* TEST RESULTS */}
      {testResults.length > 0 && (
        <div
          style={{
            marginTop: "2rem",
            padding: "1rem",
            background: "white",
            borderRadius: "12px",
          }}
        >
          <h3>Testing Results – 20% Split</h3>

          <table
            style={{
              width: "100%",
              marginTop: "1rem",
              borderCollapse: "collapse",
            }}
          >
            <thead>
              <tr style={{ background: "#f3f4f6" }}>
                <th>Year</th>
                <th>Actual</th>
                <th>Predicted</th>
                <th>Error</th>
              </tr>
            </thead>

            <tbody>
              {testResults.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{Math.round(r.actual).toLocaleString()}</td>
                  <td>{Math.round(r.predicted).toLocaleString()}</td>
                  <td style={{ color: r.error < 0 ? "red" : "green" }}>
                    {Math.round(r.error).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
};

// ======================================================
// METRIC CARD COMPONENT
// ======================================================
function MetricCard({ label, value }) {
  return (
    <div
      style={{
        flex: 1,
        background: "#f1f5f9",
        padding: "1rem",
        borderRadius: "12px",
        textAlign: "center",
        boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
      }}
    >
      <h4 style={{ margin: 0 }}>{label}</h4>
      <p style={{ fontSize: "1.25rem", fontWeight: 700 }}>{value}</p>
    </div>
  );
}

export default MLForecasting;
