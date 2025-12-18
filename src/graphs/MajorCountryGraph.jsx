import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartTooltip,
  Legend,
  LabelList,
} from "recharts";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import "../style.css";

const geoUrl =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const COLORS = [
  "#38bdf8",
  "#0ea5e9",
  "#0284c7",
  "#0369a1",
  "#075985",
  "#082f49",
];

const MAJOR_COUNTRY_ORDER = [
  "USA",
  "CANADA",
  "JAPAN",
  "AUSTRALIA",
  "ITALY",
  "NEW ZEALAND",
  "UNITED KINGDOM",
  "GERMANY",
  "SOUTH KOREA",
  "SPAIN",
  "OTHERS"
];


const MajorCountryGraph = ({ data }) => {
  const [chartType, setChartType] = useState("comparison");
  const [selectedYear, setSelectedYear] = useState("All");
  const [tooltipContent, setTooltipContent] = useState("");
  const [position, setPosition] = useState({ coordinates: [20, 20], zoom: 1 });

  const handleZoomIn = () => {
    if (position.zoom >= 4) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom * 1.5 }));
  };

  const handleZoomOut = () => {
    if (position.zoom <= 1) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom / 1.5 }));
  };

  const handleMoveEnd = (pos) => setPosition(pos);

  // 🧹 Clean dataset
  const cleanData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => ({
        country: item.country?.trim().toUpperCase() || "UNKNOWN",
        count: Number(item.count) || 0,
        year: Number(item.year),
      }))
      .filter((d) => !isNaN(d.year) && d.country !== "UNKNOWN");
  }, [data]);

  const years = Array.from(new Set(cleanData.map((d) => d.year))).sort(
    (a, b) => a - b
  );

  // 🗓 Filter by selected year
  const filteredData =
    selectedYear === "All"
      ? cleanData
      : cleanData.filter((d) => d.year === Number(selectedYear));

  // 🧮 Aggregate by country
  const aggregated = useMemo(() => {
    const totals = {};
    filteredData.forEach((d) => {
      totals[d.country] = (totals[d.country] || 0) + d.count;
    });
    return Object.entries(totals).map(([country, count]) => ({
      country,
      count,
    }));
  }, [filteredData]);

  // 🌍 Map readable names
  const nameMap = {
    USA: "United States of America",
    CANADA: "Canada",
    JAPAN: "Japan",
    AUSTRALIA: "Australia",
    ITALY: "Italy",
    "NEW ZEALAND": "New Zealand",
    "UNITED KINGDOM": "United Kingdom",
    GERMANY: "Germany",
    "SOUTH KOREA": "Republic of Korea",
    SPAIN: "Spain",
  };

  // 🗺 Aggregate for map
  const geoAggregated = useMemo(() => {
    const totals = {};
    filteredData.forEach((d) => {
      const mapped = nameMap[d.country];
      if (mapped) totals[mapped] = (totals[mapped] || 0) + d.count;
    });
    return totals;
  }, [filteredData]);

  // ✅ Safe max count handling
  const maxCountValues = Object.values(geoAggregated);
  const maxCount =
    maxCountValues.length > 0 ? Math.max(...maxCountValues) : 0;

  // ✅ Safe color scaling
  const getColor = (value) => {
    if (!value || maxCount === 0) return "#1e293b";
    const ratio = value / maxCount;
    if (ratio > 0.8) return "#38bdf8";
    if (ratio > 0.6) return "#0ea5e9";
    if (ratio > 0.4) return "#0284c7";
    if (ratio > 0.2) return "#0369a1";
    return "#075985";
  };

  const startYear = years[0] || "";
  const endYear = years[years.length - 1] || "";

  if (!cleanData.length)
    return (
      <p style={{ textAlign: "center", marginTop: "1rem" }}>
        ⚠️ No valid major country data available.
      </p>
    );

  return (
    <div className="chart-container">
      <h2 className="chart-title">Major Countries of Destination</h2>

      {/* 🔘 Toggle Buttons */}
      <div className="chart-buttons">
        <button
          className={chartType === "comparison" ? "active" : ""}
          onClick={() => setChartType("comparison")}
        >
          Comparison
        </button>
        <button
          className={chartType === "geographical" ? "active" : ""}
          onClick={() => setChartType("geographical")}
        >
          Geographical
        </button>
      </div>

      <h3
        style={{
          textAlign: "center",
          color: "#1e3a8a",
          marginTop: 20,
        }}
      >
        Filipino Emigrants by Destination Country 
      </h3>

      {/* 📅 Year Filter */}
      <div style={{ textAlign: "center", marginBottom: "15px" }}>
        <label style={{ fontWeight: "600", color: "#1e293b" }}>
          Year:{" "}
          <select
            className="chart-select"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              marginLeft: "6px",
            }}
          >
            <option value="All">All ({startYear}–{endYear})</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* 📊 Comparison Bar Chart */}
      {chartType === "comparison" && (
        <ResponsiveContainer width="95%" height={420}>
          <BarChart
  data={[...aggregated].sort((a, b) => {
    const ai = MAJOR_COUNTRY_ORDER.indexOf(a.country);
    const bi = MAJOR_COUNTRY_ORDER.indexOf(b.country);
    if (ai === -1 && bi === -1) return b.count - a.count; // fallback
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi; // follow logical order
  })}
  layout="vertical"

            margin={{ top: 20, right: 30, left: 60, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="country" type="category" />
            <RechartTooltip />
            <Legend />
            <Bar dataKey="count" fill="#0ea5e9" barSize={25}>
              <LabelList
                dataKey="count"
                position="right"
                style={{ fill: "#1e293b", fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* 🌍 Geographical Map */}
      {chartType === "geographical" && (
        <>
          {Object.keys(geoAggregated).length === 0 ? (
            <p style={{ textAlign: "center", color: "#64748b" }}>
              ⚠️ No geographical data available for this year.
            </p>
          ) : (
            <div
              style={{
                backgroundColor: "#0f172a",
                borderRadius: "12px",
                padding: "10px",
                width: "100%",
                height: "520px",
                position: "relative",
              }}
            >
              <ComposableMap
                projectionConfig={{
                  scale: 160,
                  center: [20, 20],
                }}
                style={{
                  backgroundColor: "#0f172a",
                  borderRadius: "10px",
                  width: "100%",
                  height: "100%",
                }}
              >
                <ZoomableGroup
                  zoom={position.zoom}
                  center={position.coordinates}
                  onMoveEnd={handleMoveEnd}
                >
                  <Geographies geography={geoUrl}>
                    {({ geographies }) =>
                      geographies.map((geo) => {
                        const name = geo.properties.name;
                        const value = geoAggregated[name];
                        return (
                          <Geography
                            key={geo.rsmKey}
                            geography={geo}
                            fill={getColor(value)}
                            stroke="#1e293b"
                            onMouseEnter={() =>
                              setTooltipContent(
                                `${name}: ${value ? value.toLocaleString() : 0}`
                              )
                            }
                            onMouseLeave={() => setTooltipContent("")}
                            style={{
                              default: { outline: "none" },
                              hover: { fill: "#38bdf8", outline: "none" },
                            }}
                          />
                        );
                      })
                    }
                  </Geographies>
                </ZoomableGroup>
              </ComposableMap>

              {/* Tooltip */}
              {tooltipContent && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "20px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "rgba(255,255,255,0.1)",
                    color: "#f8fafc",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "0.95rem",
                    pointerEvents: "none",
                  }}
                >
                  {tooltipContent}
                </div>
              )}

              {/* Zoom Controls */}
              <div
                style={{
                  position: "absolute",
                  top: "15px",
                  right: "15px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <button
                  onClick={handleZoomIn}
                  style={{
                    background: "#1e40af",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    cursor: "pointer",
                  }}
                >
                  ＋
                </button>
                <button
                  onClick={handleZoomOut}
                  style={{
                    background: "#1e40af",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    cursor: "pointer",
                  }}
                >
                  －
                </button>
              </div>

              {/* Legend */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "10px",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span style={{ fontSize: "14px", color: "#000000ff" }}>Low</span>
                {COLORS.map((c, i) => (
                  <div
                    key={i}
                    style={{
                      width: "35px",
                      height: "12px",
                      background: c,
                      borderRadius: "2px",
                    }}
                  ></div>
                ))}
                <span style={{ fontSize: "14px", color: "#000000ff" }}>High</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MajorCountryGraph;
