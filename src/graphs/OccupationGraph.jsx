import React, { useState, useEffect, useMemo } from "react";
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
} from "recharts";
import "../style.css";

const COLORS = [
  "#2563eb", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#06b6d4", "#84cc16", "#ec4899",
  "#f97316", "#14b8a6", "#3b82f6", "#eab308",
  "#64748b", "#7c3aed",
];

const OccupationGraph = ({ data }) => {
  const [chartType, setChartType] = useState("trends");
  const [selectedOccupations, setSelectedOccupations] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // 🧹 Clean & normalize data
  const cleanData = data
    .map((item) => ({
      ...item,
      year: Number(item.year),
      count: Number(item.count) || 0,
      occupation: item.occupation?.trim() || "Unknown",
    }))
    .filter((d) => !isNaN(d.year) && d.occupation);

  // 🎯 Extract unique years & occupations
  const years = Array.from(new Set(cleanData.map((d) => d.year))).sort((a, b) => a - b);
  const OCCUPATION_ORDER = [
  "Prof'l, Tech'l, & Related Workers",
  "Managerial, Executive, and Administrative Workers",
  "Clerical Workers",
  "Sales Workers",
  "Service Workers",
  "Agri, Animal Husbandry, Forestry Workers & Fishermen",
  "Production Process, Transport Equipment Operators, & Laborers",
  "Members of the Armed Forces",
  "Housewives",
  "Retirees",
  "Students",
  "Minors (Below 7 years old)",
  "Out of School Youth",
  "Refugees",
  "No Occupation Reported"
];

const occupations = Array.from(new Set(cleanData.map((d) => d.occupation)))
  .sort((a, b) => {
    const ai = OCCUPATION_ORDER.indexOf(a);
    const bi = OCCUPATION_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });


  // ✅ Automatically select all lines on load
  useEffect(() => {
    if (occupations.length > 0 && selectedOccupations.length === 0) {
      setSelectedOccupations(occupations);
    }
  }, [occupations]);

  // 🧩 Group data by year
  const groupedByYear = useMemo(() => {
    const result = {};
    cleanData.forEach((d) => {
      if (!result[d.year]) result[d.year] = { year: d.year };
      result[d.year][d.occupation] = d.count;
    });
    return Object.values(result);
  }, [cleanData]);

  const startYear = years[0] || "";
  const endYear = years[years.length - 1] || "";

  // ⚠️ No data
  if (!cleanData.length)
    return (
      <p style={{ textAlign: "center", marginTop: "1rem" }}>
        ⚠️ No valid occupation data available.
      </p>
    );

  // ✅ Toggle single occupation
  const handleToggle = (occ) => {
    setSelectedOccupations((prev) =>
      prev.includes(occ)
        ? prev.filter((a) => a !== occ)
        : [...prev, occ]
    );
  };

  // ✅ Select/Deselect all
  const toggleSelectAll = () => {
    setSelectedOccupations((prev) =>
      prev.length === occupations.length ? [] : occupations
    );
  };

  // ✅ Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".dropdown-container")) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <div className="chart-container">
      <h2 className="chart-title">Occupation Visualization</h2>

      {/* Chart Type Toggle */}
      <div className="chart-buttons">
        <button
          className={chartType === "trends" ? "active" : ""}
          onClick={() => setChartType("trends")}
        >
          Trends
        </button>
        <button
          className={chartType === "composition" ? "active" : ""}
          onClick={() => setChartType("composition")}
        >
          Composition
        </button>
      </div>

      {/* 🟦 Trends */}
      {chartType === "trends" && (
        <>
          <h3 style={{ textAlign: "center", color: "#1e3a8a", marginTop: 20 }}>
            Trends of Emigrants by Occupation 
          </h3>

          {/* Dropdown checkbox filter */}
          <div style={{ textAlign: "center", marginBottom: "10px" }}>
            <div
              className="dropdown-container"
              style={{ display: "inline-block", position: "relative" }}
            >
              <button
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="chart-select"
                style={{
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 14px",
                  cursor: "pointer",
                }}
              >
                🧰 Select Occupations ▾
              </button>

              {dropdownOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: "110%",
                    left: 0,
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "8px 12px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                    maxHeight: "250px",
                    overflowY: "auto",
                    zIndex: 20,
                    minWidth: "260px",
                    textAlign: "left",
                  }}
                >
                  <label
                    style={{
                      display: "block",
                      fontWeight: "bold",
                      marginBottom: "6px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedOccupations.length === occupations.length}
                      onChange={toggleSelectAll}
                    />{" "}
                    Select All
                  </label>
                  <hr style={{ margin: "6px 0" }} />
                  {[...occupations].sort((a, b) => {
  const OCCUPATION_ORDER = [
    "Prof'l, Tech'l, & Related Workers",
    "Managerial, Executive, and Administrative Workers",
    "Clerical Workers",
    "Sales Workers",
    "Service Workers",
    "Agri, Animal Husbandry, Forestry Workers & Fishermen",
    "Production Process, Transport Equipment Operators, & Laborers",
    "Members of the Armed Forces",
    "Housewives",
    "Retirees",
    "Students",
    "Minors (Below 7 years old)",
    "Out of School Youth",
    "Refugees",
    "No Occupation Reported"
  ];
  const ai = OCCUPATION_ORDER.indexOf(a);
  const bi = OCCUPATION_ORDER.indexOf(b);
  if (ai === -1 && bi === -1) return a.localeCompare(b);
  if (ai === -1) return 1;
  if (bi === -1) return -1;
  return ai - bi;
}).map((occ, i) => (

                    <label
                      key={i}
                      style={{
                        display: "block",
                        padding: "3px 0",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedOccupations.includes(occ)}
                        onChange={() => handleToggle(occ)}
                      />{" "}
                      {occ}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Line Chart */}
          <ResponsiveContainer width="95%" height={420}>
            <LineChart data={groupedByYear}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              {selectedOccupations.map((occ, i) => (
                <Line
                  key={occ}
                  type="monotone"
                  dataKey={occ}
                  stroke={COLORS[i % COLORS.length]}
                  strokeWidth={2.5}
                  dot={{
                    r: 5,
                    stroke: "#fff",
                    strokeWidth: 1.5,
                    fill: COLORS[i % COLORS.length],
                  }}
                  activeDot={{
                    r: 7,
                    stroke: "#0f172a",
                    strokeWidth: 2,
                    fill: COLORS[i % COLORS.length],
                  }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </>
      )}

      {/* 🟩 Composition */}
      {chartType === "composition" && (
        <>
          <h3 style={{ textAlign: "center", color: "#1e3a8a", marginTop: 20 }}>
            Occupational Composition by Year 
          </h3>
          <ResponsiveContainer width="95%" height={420}>
            <BarChart data={groupedByYear}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              {occupations.map((occ, i) => (
                <Bar
                  key={occ}
                  dataKey={occ}
                  stackId="occupation"
                  fill={COLORS[i % COLORS.length]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
};

export default OccupationGraph;
