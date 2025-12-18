import React, { useState, useEffect } from "react";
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

const AgeGraph = ({ data }) => {
  const [chartType, setChartType] = useState("trends");
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // 🎨 Color palette
  const COLORS = [
    "#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd",
    "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf",
  ];

  // ✅ Clean data
  const cleanData = data
    .map((d) => ({
      year: Number(d.year),
      ageGroup: d.ageGroup,
      count: Number(d.count) || 0,
    }))
    .filter((d) => !isNaN(d.year) && !isNaN(d.count))
    .sort((a, b) => a.year - b.year);

  if (!cleanData.length) {
    return (
      <div className="chart-container">
        <h2 className="chart-title">Age Visualization</h2>
        <p style={{ textAlign: "center", marginTop: "1rem", color: "#6b7280" }}>
          ⚠️ No data available for visualization.
        </p>
      </div>
    );
  }

  const years = [...new Set(cleanData.map((d) => d.year))];
  // ✅ Fixed logical order for age groups
const AGE_ORDER = [
  "14 - Below",
  "15 - 19",
  "20 - 24",
  "25 - 29",
  "30 - 34",
  "35 - 39",
  "40 - 44",
  "45 - 49",
  "50 - 54",
  "55 - 59",
  "60 - 64",
  "65 - 69",
  "70 - Above",
  "Not Reported /No Response"
];

// ✅ Sort age groups according to fixed order
const ageGroups = [...new Set(cleanData.map((d) => d.ageGroup))].sort((a, b) => {
  const ai = AGE_ORDER.findIndex((x) => a.trim().toLowerCase().includes(x.toLowerCase()));
  const bi = AGE_ORDER.findIndex((x) => b.trim().toLowerCase().includes(x.toLowerCase()));
  if (ai === -1 && bi === -1) return a.localeCompare(b); // fallback alphabetical
  if (ai === -1) return 1;
  if (bi === -1) return -1;
  return ai - bi;
});

  const startYear = years[0];
  const endYear = years[years.length - 1];

  useEffect(() => {
  document.documentElement.style.setProperty("--year-count", years.length);
}, [years]);


  // 🧩 Structure data for Trends/Composition
  const structuredData = years.map((year) => {
    const record = { year };
    cleanData
      .filter((d) => d.year === year)
      .forEach((r) => {
        record[r.ageGroup] = r.count;
      });
    return record;
  });

  // 🧠 Default all selected
  useEffect(() => {
    setSelectedGroups(ageGroups);
  }, [data]);

  // 🧭 Toggle select
  const handleToggle = (group) => {
    setSelectedGroups((prev) =>
      prev.includes(group)
        ? prev.filter((g) => g !== group)
        : [...prev, group]
    );
  };

  // 🔘 Select/Deselect all
  const handleSelectAll = () => {
    if (selectedGroups.length === ageGroups.length) setSelectedGroups([]);
    else setSelectedGroups([...ageGroups]);
  };

  const displayedGroups = selectedGroups;

  const dropdownLabel =
    selectedGroups.length === 0
      ? "None Selected"
      : selectedGroups.length === ageGroups.length
      ? "All Age Groups"
      : `${selectedGroups.length} Selected`;

  // 🌡️ Heatmap color helper
  const getColor = (value, max) => {
    if (max === 0) return "#f9fafb";
    const intensity = value / max;
    const hue = 220 - intensity * 180; // blue → red gradient
    return `hsl(${hue}, 80%, ${60 - intensity * 25}%)`;
  };

  // 🔢 Prepare heatmap grid
  const maxCount = Math.max(...cleanData.map((d) => d.count));
  const heatmapData = [];
  ageGroups.forEach((group) => {
    years.forEach((year) => {
      const found = cleanData.find((d) => d.year === year && d.ageGroup === group);
      heatmapData.push({
        year,
        ageGroup: group,
        count: found ? found.count : 0,
      });
    });
  });

  return (
    <div className="chart-container" style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <h2 className="chart-title">Age Visualization</h2>

      {/* Control Panel */}
      <div
        className="chart-controls"
        style={{
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* Chart Type Buttons */}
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
          <button
            className={chartType === "heatmap" ? "active" : ""}
            onClick={() => setChartType("heatmap")}
          >
            Heatmap
          </button>
        </div>

        {/* Dropdown Checkbox Filter for Trends */}
        {chartType === "trends" && (
          <div style={{ position: "relative" }}>
            <button
              className="dropdown-button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              {dropdownLabel} ▼
            </button>

            {dropdownOpen && (
              <div
                className="dropdown-menu"
                style={{
                  position: "absolute",
                  top: "110%",
                  left: 0,
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "10px",
                  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                  zIndex: 10,
                  width: "220px",
                  maxHeight: "240px",
                  overflowY: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "6px",
                  }}
                >
                  <strong style={{ fontSize: "0.9rem" }}>Select Age Groups</strong>
                  <button
                    style={{
                      background: "transparent",
                      color: "#2563eb",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "0.8rem",
                      fontWeight: "500",
                    }}
                    onClick={handleSelectAll}
                  >
                    {selectedGroups.length === ageGroups.length
                      ? "Deselect All"
                      : "Select All"}
                  </button>
                </div>
                {ageGroups.map((group, i) => {
                  const active = selectedGroups.includes(group);
                  return (
                    <label
                      key={group}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "4px",
                        fontSize: "0.9rem",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => handleToggle(group)}
                        style={{
                          accentColor: COLORS[i % COLORS.length],
                          marginRight: "8px",
                        }}
                      />
                      <span
                        style={{
                          color: active
                            ? COLORS[i % COLORS.length]
                            : "#475569",
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        {group}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 📈 Trends Chart */}
      {chartType === "trends" && (
        <>
          <h3
            style={{
              textAlign: "center",
              marginTop: "20px",
              color: "#1e3a8a",
            }}
          >
            Trends of Emigrants by Age Group 
          </h3>

          <div style={{ width: "95%", height: "450px", margin: "0 auto" }}>
            <ResponsiveContainer width="95%" height="100%">
              <LineChart data={structuredData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip />
                <Legend />
                {displayedGroups.length === 0 ? (
                  <text
                    x="50%"
                    y="50%"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="14"
                  >
                    No age group selected
                  </text>
                ) : (
                  displayedGroups.map((group, index) => (
                    <Line
                      key={group}
                      type="monotone"
                      dataKey={group}
                      stroke={COLORS[index % COLORS.length]}
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      name={group}
                    />
                  ))
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* 🧱 Composition (Stacked Bar) */}
      {chartType === "composition" && (
        <>
          <h3 style={{ textAlign: "center", marginTop: "20px", color: "#1e3a8a" }}>
            Composition of Age Groups by Year 
          </h3>

          <div style={{ width: "95%", height: "500px", margin: "0 auto" }}>
            <ResponsiveContainer width="95%" height="100%">
              <BarChart
                data={structuredData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip />
                <Legend />
                {ageGroups.map((group, index) => (
                  <Bar
                    key={group}
                    dataKey={group}
                    stackId="a"
                    fill={COLORS[index % COLORS.length]}
                    name={group}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* 🌡️ Heatmap */}
      {chartType === "heatmap" && (
        <>
          <h3 style={{ textAlign: "center", marginTop: "20px", color: "#1e3a8a" }}>
            Heatmap of Emigrants by Age Group and Year
          </h3>

          <div
            style={{
              width: "95%",
              margin: "0 auto",
              overflowX: "auto",
              background: "#f9fafb",
              padding: "20px",
              borderRadius: "12px",
            }}
          >
            <table
              style={{
                borderCollapse: "collapse",
                width: "100%",
                textAlign: "center",
                fontSize: "0.9rem",
              }}
            >
              <thead>
                <tr>
                  <th style={{ padding: "8px", background: "#e2e8f0" }}>Age Group</th>
                  {years.map((year) => (
                    <th key={year} style={{ padding: "8px", background: "#e2e8f0", color: "#000000" }}>
                      {year}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ageGroups.map((group) => (
                  <tr key={group}>
                    <td
                      style={{
                        fontWeight: "600",
                        padding: "8px",
                        background: "#f1f5f9",
                      }}
                    >
                      {group}
                    </td>
                    {years.map((year) => {
                      const item = heatmapData.find(
                        (d) => d.year === year && d.ageGroup === group
                      );
                      const color = getColor(item.count, maxCount);
                      return (
                        <td
                          key={`${group}-${year}`}
                          title={`${group}, ${year}: ${item.count.toLocaleString()}`}
                          style={{
                            background: color,
                            color: item.count > maxCount * 0.5 ? "#fff" : "#000",
                            padding: "8px",
                            border: "1px solid #fff",
                            minWidth: "30px",
                          }}
                        >
                          {item.count ? item.count.toLocaleString() : "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* 🔸 Color Legend */}
            <div
              style={{
                marginTop: "15px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
              }}
            >
              <span style={{ fontSize: "0.8rem" }}>Low</span>
              <div
                style={{
                  background: "linear-gradient(to right, hsl(220,80%,60%), hsl(40,80%,35%))",
                  width: "200px",
                  height: "12px",
                  borderRadius: "6px",
                }}
              ></div>
              <span style={{ fontSize: "0.8rem" }}>High</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AgeGraph;
