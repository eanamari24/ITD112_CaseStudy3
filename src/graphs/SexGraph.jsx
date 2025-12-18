import React, { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  BarChart,
  Bar,
  LabelList,
} from "recharts";
import "../style.css";

const SexGraph = ({ data }) => {
  const [chartType, setChartType] = useState("trends");
  const [genderFilter, setGenderFilter] = useState("all");
  const [isAverage, setIsAverage] = useState(true); // ✅ New toggle for average/total

  const COLORS = { male: "#2563eb", female: "#ef4444" };

  // ✅ Clean & normalize data
  const cleanData = data
    .map((item) => {
      const cleaned = { ...item };
      cleaned.year = Number(cleaned.year);
      cleaned.male = Number(cleaned.male) || 0;
      cleaned.female = Number(cleaned.female) || 0;
      cleaned.total = cleaned.male + cleaned.female;
      cleaned.sexRatio = cleaned.female === 0 ? 0 : (cleaned.male / cleaned.female) * 100;
      return cleaned;
    })
    .filter((d) => !isNaN(d.year))
    .sort((a, b) => a.year - b.year);

  const startYear = cleanData[0]?.year || "";
  const endYear = cleanData[cleanData.length - 1]?.year || "";

  if (!cleanData.length) {
    return (
      <div className="chart-container">
        <h2 className="chart-title">Sex Visualization</h2>
        <p style={{ textAlign: "center", marginTop: "1rem", color: "#6b7280" }}>
          ⚠️ No data available for visualization.
        </p>
      </div>
    );
  }

  // 🧮 Group by 5-year ranges (used for Population Pyramid)
  const groupByFiveYears = (data, startYear) => {
    const grouped = {};
    data.forEach((item) => {
      const rangeStart = Math.floor((item.year - startYear) / 5) * 5 + startYear;
      const rangeEnd = rangeStart + 4;
      const rangeLabel = `${rangeStart}-${rangeEnd}`;
      if (!grouped[rangeLabel]) {
        grouped[rangeLabel] = { range: rangeLabel, male: 0, female: 0, count: 0 };
      }
      grouped[rangeLabel].male += item.male;
      grouped[rangeLabel].female += item.female;
      grouped[rangeLabel].count++;
    });

    return Object.values(grouped).map((g) => ({
      range: g.range,
      male: isAverage ? Math.round(g.male / g.count) : g.male,
      female: isAverage ? Math.round(g.female / g.count) : g.female,
    }));
  };

  // 🧩 Data preparation
  const pyramidData = groupByFiveYears(cleanData, startYear).map((g) => ({
    range: g.range,
    male: -g.male,
    female: g.female,
  }));

  return (
    <div className="chart-container">
      <h2 className="chart-title">Sex Visualization</h2>

      {/* Controls */}
      <div className="chart-controls">
        {/* Chart Type Switch */}
        <div className="chart-buttons">
          <button
            className={chartType === "trends" ? "active" : ""}
            onClick={() => setChartType("trends")}
          >
            Trends
          </button>
          <button
            className={chartType === "distribution" ? "active" : ""}
            onClick={() => setChartType("distribution")}
          >
            Distribution
          </button>
        </div>

        {/* Gender Filter (for Trends only) */}
        {chartType === "trends" && (
          <div className="chart-buttons">
            <button
              className={genderFilter === "all" ? "active" : ""}
              onClick={() => setGenderFilter("all")}
            >
              All Genders
            </button>
            <button
              className={genderFilter === "male" ? "active" : ""}
              onClick={() => setGenderFilter("male")}
            >
              Male Only
            </button>
            <button
              className={genderFilter === "female" ? "active" : ""}
              onClick={() => setGenderFilter("female")}
            >
              Female Only
            </button>
          </div>
        )}

        {/* 🆕 Average/Total Toggle (for Distribution only) */}
        {chartType === "distribution" && (
          <div className="chart-buttons">
            <button
              className={isAverage ? "active" : ""}
              onClick={() => setIsAverage(true)}
            >
              Average per Range
            </button>
            <button
              className={!isAverage ? "active" : ""}
              onClick={() => setIsAverage(false)}
            >
              Total per Range
            </button>
          </div>
        )}
      </div>

      {/* 📈 Trends (Year-by-Year Line Chart) */}
      {chartType === "trends" && (
        <>
          <h3
            style={{
              textAlign: "center",
              marginTop: "20px",
              color: "#1e3a8a",
            }}
          >
            Trends of Emigrants by Sex
          </h3>

          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={cleanData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />

              {(genderFilter === "male" || genderFilter === "all") && (
                <Line
                  type="monotone"
                  dataKey="male"
                  stroke={COLORS.male}
                  strokeWidth={3}
                  dot={{ r: 4, fill: COLORS.male }}
                  name="Male"
                />
              )}

              {(genderFilter === "female" || genderFilter === "all") && (
                <Line
                  type="monotone"
                  dataKey="female"
                  stroke={COLORS.female}
                  strokeWidth={3}
                  dot={{ r: 4, fill: COLORS.female }}
                  name="Female"
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </>
      )}

      {/* 🧍‍♂️🧍‍♀️ Population Pyramid (Grouped by 5-Year Ranges) */}
      {chartType === "distribution" && (
        <>
          <h3
            style={{
              textAlign: "center",
              marginTop: "20px",
              color: "#1e3a8a",
            }}
          >
            Population Pyramid by Sex  —{" "}
            {isAverage ? "Average per Range" : "Total per Range"}
          </h3>

          <ResponsiveContainer width="100%" height={500}>
            <BarChart
              data={pyramidData}
              layout="vertical"
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                tickFormatter={(val) => Math.abs(val)}
                domain={["auto", "auto"]}
              />
              <YAxis dataKey="range" type="category" interval={0} />
              <Tooltip formatter={(val) => Math.abs(val)} />
              <Legend />

              <Bar dataKey="male" fill={COLORS.male} name="Male">
                <LabelList
                  dataKey="male"
                  position="insideLeft"
                  formatter={(val) => Math.abs(val)}
                  style={{
                    fontSize: 11,
                    fill: "#fff",
                    fontWeight: 500,
                    textAnchor: "middle",
                  }}
                />
              </Bar>

              <Bar dataKey="female" fill={COLORS.female} name="Female">
                <LabelList
                  dataKey="female"
                  position="insideRight"
                  formatter={(val) => Math.abs(val)}
                  style={{
                    fontSize: 11,
                    fill: "#fff",
                    fontWeight: 500,
                    textAnchor: "middle",
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
};

export default SexGraph;
