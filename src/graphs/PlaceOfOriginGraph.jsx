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
import phGeoJson from "../assets/philippines-provinces.json";

const REGION_ORDER = [
  "Region I - Ilocos Region",
  "Region II - Cagayan Valley",
  "Region III - Central Luzon",
  "Region IV A - CALABARZON",
  "Region IV B - MIMAROPA",
  "Region V - Bicol Region",
  "Region VI - Western Visayas",
  "Region VII - Central Visayas",
  "Region VIII - Eastern Visayas",
  "Region IX - Zamboanga Peninsula",
  "Region X - Northern Mindanao",
  "Region XI - Davao Region",
  "Region XII - SOCCSKSARGEN",
  "Region XIII - Caraga",
  "Cordillera Administrative Region (CAR)",
  "National Capital Region (NCR)",
  "Autonomous Region in Muslim Mindanao (ARMM)",
  "Not Reported / No Response"
];


const PlaceOfOriginGraph = ({ data }) => {
  const [chartType, setChartType] = useState("comparison");
  const [selectedYear, setSelectedYear] = useState("All");
  const [tooltipContent, setTooltipContent] = useState("");
  const [position, setPosition] = useState({
    coordinates: [122, 11],
    zoom: 1.8,
  });

  // ✅ Zoom Controls
  const handleZoomIn = () => {
    if (position.zoom >= 8) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom * 1.3 }));
  };

  const handleZoomOut = () => {
    if (position.zoom <= 0.9) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom / 1.3 }));
  };

  const handleMoveEnd = (pos) => setPosition(pos);

  // 🧹 Clean data
  const cleanData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => ({
        region: item.region?.trim() || "Unknown",
        count: Number(item.count) || 0,
        year: Number(item.year),
      }))
      .filter((d) => !isNaN(d.year) && d.region !== "Unknown");
  }, [data]);

  const years = Array.from(new Set(cleanData.map((d) => d.year))).sort(
    (a, b) => a - b
  );

  // 📅 Filter by year
  const filteredData =
    selectedYear === "All"
      ? cleanData
      : cleanData.filter((d) => d.year === Number(selectedYear));

  // 🧮 Aggregate counts by region
  const aggregated = useMemo(() => {
    const totals = {};
    filteredData.forEach((d) => {
      totals[d.region] = (totals[d.region] || 0) + d.count;
    });
    return Object.entries(totals)
  .map(([region, count]) => ({ region, count }))
  .sort((a, b) => {
    const ai = REGION_ORDER.indexOf(a.region);
    const bi = REGION_ORDER.indexOf(b.region);
    if (ai === -1 && bi === -1) return a.region.localeCompare(b.region);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  }, [filteredData]);

  // 🧩 Region normalization
  const regionNames = {
    "Region I - Ilocos Region": "Ilocos",
    "Region II - Cagayan Valley": "Cagayan Valley",
    "Region III - Central Luzon": "Central Luzon",
    "Region IV A - CALABARZON": "Calabarzon",
    "Region IV B - MIMAROPA": "Mimaropa",
    "Region V - Bicol Region": "Bicol",
    "Region VI - Western Visayas": "Western Visayas",
    "Region VII - Central Visayas": "Central Visayas",
    "Region VIII - Eastern Visayas": "Eastern Visayas",
    "Region IX - Zamboanga Peninsula": "Zamboanga Peninsula",
    "Region X - Northern Mindanao": "Northern Mindanao",
    "Region XI - Davao Region": "Davao",
    "Region XII - SOCCSKSARGEN": "Soccsksargen",
    "Region XIII - Caraga": "Caraga",
    "Autonomous Region in Muslim Mindanao (ARMM)":
      "Autonomous Region in Muslim Mindanao",
    "Cordillera Administrative Region (CAR)": "Cordillera Administrative Region",
    "National Capital Region (NCR)": "National Capital Region",
  };

  const geoAggregated = useMemo(() => {
    const totals = {};
    filteredData.forEach((d) => {
      const shortName = regionNames[d.region] || d.region;
      totals[shortName.toLowerCase()] =
        (totals[shortName.toLowerCase()] || 0) + d.count;
    });
    return totals;
  }, [filteredData]);

  const maxCount = Math.max(...Object.values(geoAggregated), 0);

  const getColor = (value) => {
    if (!value) return "#2b2b2b";
    const ratio = value / maxCount;
    if (ratio > 0.8) return "#ff7f00";
    if (ratio > 0.6) return "#ff9f1c";
    if (ratio > 0.4) return "#ffb347";
    if (ratio > 0.2) return "#ffd166";
    return "#fff3b0";
  };

  const startYear = years[0] || "";
  const endYear = years[years.length - 1] || "";

  if (!cleanData.length)
    return (
      <p style={{ textAlign: "center", marginTop: "1rem" }}>
        ⚠️ No valid regional data available.
      </p>
    );

  return (
    <div className="chart-container">
      <h2 className="chart-title">Place of Origin by Region</h2>

      {/* Toggle Buttons */}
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
        Filipino Emigrants by Region 
      </h3>

      {/* Year Dropdown */}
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

      {/* 📊 Comparison Chart */}
      {chartType === "comparison" && (
        <ResponsiveContainer width="95%" height={500}>
          <BarChart
            data={aggregated}
            layout="vertical"
            margin={{ top: 20, right: 30, left: 100, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis
  dataKey="region"
  type="category"
  width={280} // ⬅ increase width to fit longer names
  tick={{ fontSize: 12, fill: "#1e293b", width: 270, wordWrap: "break-word" }}
  interval={0} // ⬅ ensures every label is shown
/>

            <RechartTooltip />
            <Legend />
            <Bar dataKey="count" fill="#0ea5e9" barSize={20}>
              <LabelList
                dataKey="count"
                position="right"
                style={{ fill: "#1e293b", fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* 🗺 Geographical Map */}
      {chartType === "geographical" && (
        <div
          style={{
            backgroundColor: "#0f172a",
            borderRadius: "12px",
            padding: "10px",
            width: "100%",
            height: "520px",
            position: "relative",
            boxShadow: "0 0 20px rgba(255, 136, 0, 0.4)",
            border: "1px solid rgba(255, 136, 0, 0.3)",
          }}
        >
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{
              scale: 2400,
              center: [122, 10],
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
              <Geographies geography={phGeoJson}>
                {({ geographies }) =>
                  geographies.map((geo) => {
                    const region = geo.properties.name.trim().toLowerCase();
                    const value = geoAggregated[region] || 0;

                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={getColor(value)}
                        stroke="#1e293b"
                        onMouseEnter={() =>
                          setTooltipContent(
                            `${geo.properties.name}: ${value.toLocaleString()}`
                          )
                        }
                        onMouseLeave={() => setTooltipContent("")}
                        style={{
                          default: { outline: "none" },
                          hover: {
                            fill: "#ff6b00",
                            outline: "none",
                            filter: "drop-shadow(0 0 8px #ffae42)",
                            transition: "all 0.3s ease",
                          },
                        }}
                      />
                    );
                  })
                }
              </Geographies>
            </ZoomableGroup>
          </ComposableMap>

          {/* 🟧 Legend */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "8px",
              marginTop: "10px",
            }}
          >
            <span style={{ color: "#000000ff", fontSize: "0.9rem" }}>Low</span>
            {["#fff3b0", "#ffd166", "#ffb347", "#ff9f1c", "#ff7f00"].map(
              (c, i) => (
                <div
                  key={i}
                  style={{
                    width: "35px",
                    height: "14px",
                    backgroundColor: c,
                    borderRadius: "3px",
                    boxShadow: "0 0 6px rgba(255, 136, 0, 0.4)",
                  }}
                />
              )
            )}
            <span style={{ color: "#000000ff", fontSize: "0.9rem" }}>High</span>
          </div>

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
        </div>
      )}
    </div>
  );
};

export default PlaceOfOriginGraph;
