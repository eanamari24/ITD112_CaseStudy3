import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LabelList,
} from "recharts";
import "../style.css";

const CivilStatusGraph = ({ data }) => {
  const [chartType, setChartType] = useState("comparison");
  const [selectedYear, setSelectedYear] = useState("All");

  const COLORS = ["#2563eb", "#82ca9d", "#ffc658", "#ff8042", "#8dd1e1", "#d0ed57"];
  const CATEGORIES = ["single", "married", "widower", "separated", "divorced", "notReported"];

  // ✅ Clean & normalize data (avoid non-numeric errors)
  const cleanData = data
    .map((item) => {
      const cleaned = { ...item };
      Object.keys(cleaned).forEach((key) => {
        if (key !== "year") cleaned[key] = Number(cleaned[key]) || 0;
      });
      cleaned.year = Number(cleaned.year);
      return cleaned;
    })
    .filter((d) => !isNaN(d.year));

  // 📅 Extract all valid years
  const years = useMemo(() => {
    const validYears = cleanData.map((d) => d.year);
    if (!validYears.length) return [];
    const min = Math.min(...validYears);
    const max = Math.max(...validYears);
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  }, [cleanData]);

  // 🎯 Filtered view
  const filteredData =
    selectedYear === "All"
      ? cleanData.sort((a, b) => a.year - b.year)
      : cleanData.filter((d) => d.year === Number(selectedYear));

  // 🧩 Transform data for single-year view
  const categoryViewData =
    selectedYear !== "All"
      ? CATEGORIES.map((key) => ({
          category: key.charAt(0).toUpperCase() + key.slice(1),
          count: filteredData.length ? filteredData[0][key] || 0 : 0,
        }))
      : [];

  // ⚠️ Handle no data available
  if (!filteredData || filteredData.length === 0) {
    return (
      <div className="chart-container">
        <h2 className="chart-title">Civil Status Visualization</h2>
        <p style={{ textAlign: "center", marginTop: "1rem", color: "#6b7280" }}>
          ⚠️ No data available for the selected year or dataset.
        </p>
      </div>
    );
  }

  return (
    <div className="chart-wrapper">
      <div className="chart-container">
        <h2 className="chart-title">Civil Status Visualization</h2>

        {/* Controls */}
        <div className="chart-controls">
          <div>
            <label>
              Year:{" "}
              <select
                className="chart-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                <option value="All">All (1988–2020)</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="chart-buttons">
            <button
              className={chartType === "comparison" ? "active" : ""}
              onClick={() => setChartType("comparison")}
            >
              Comparison
            </button>
            <button
              className={chartType === "trends" ? "active" : ""}
              onClick={() => setChartType("trends")}
            >
              Trends
            </button>
          </div>
        </div>

        {/* 📊 Dynamic Graph Title */}
        <h3
          style={{
            textAlign: "center",
            fontWeight: "700",
            color: "#0b3b82",
            margin: "10px 0",
          }}
        >
          {chartType === "comparison"
            ? "Comparison of Emigrants by Civil Status"
            : "Trends of Emigrants by Civil Status"}
        </h3>

        {/* Comparison Chart */}
        {chartType === "comparison" && (
          <ResponsiveContainer width="100%" height="100%">
            {selectedYear === "All" ? (
              <BarChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip />
                <Legend />
                {CATEGORIES.map((key, i) => (
                  <Bar key={key} dataKey={key} fill={COLORS[i]} />
                ))}
              </BarChart>
            ) : (
              <BarChart data={categoryViewData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#2563eb">
                  <LabelList
                    dataKey="count"
                    position="top"
                    style={{ fontSize: 12, fill: "#1e293b", fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        )}

        {/* Trends Chart */}
        {chartType === "trends" && (
          <ResponsiveContainer width="100%" height="100%">
            {selectedYear === "All" ? (
              // Multi-year trend (no total line)
              <LineChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip />
                <Legend />
                {CATEGORIES.map((key, i) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={COLORS[i]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            ) : (
              // Single-year breakdown
              <LineChart data={categoryViewData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#2563eb" }}
                >
                  <LabelList
                    dataKey="count"
                    position="top"
                    style={{ fontSize: 12, fill: "#1e293b", fontWeight: 600 }}
                  />
                </Line>
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default CivilStatusGraph;
