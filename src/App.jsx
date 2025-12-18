import React, { useEffect, useState } from "react";
import {
  addEmigrant,
  getEmigrants,
  updateEmigrant,
  deleteEmigrant,
} from "./services/emigrantsService";
import { auth } from "./firebase";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import UploadCivilStatusCSV from "./components/UploadCivilStatusCSV";
import UploadSexCSV from "./components/UploadSexCSV";
import UploadAgeCSV from "./components/UploadAgeCSV";
import UploadEducationCSV from "./components/UploadEducationCSV";
import UploadOccupationCSV from "./components/UploadOccupationCSV";
import UploadMajorCountryCSV from "./components/UploadMajorCountryCSV";
import UploadAllCountriesCSV from "./components/UploadAllCountriesCSV";
import UploadPlaceOfOriginCSV from "./components/UploadPlaceOfOriginCSV";
import CivilStatusGraph from "./graphs/CivilStatusGraph";
import SexGraph from "./graphs/SexGraph";
import AgeGraph from "./graphs/AgeGraph";
import EducationGraph from "./graphs/EducationGraph";
import OccupationGraph from "./graphs/OccupationGraph";
import MajorCountryGraph from "./graphs/MajorCountryGraph";
import AllCountryGraph from "./graphs/AllCountryGraph";
import PlaceOfOriginGraph from "./graphs/PlaceOfOriginGraph";
import MLForecasting from "./forecasting/MLForecasting";

import "./style.css";

/* =========================
   Fixed Sidebar 
========================= */
function Sidebar({ view, setView, onLogout }) {
  return (
    <div className="sidebar">
      <h2>Emigrants</h2>
      <button className={view === "home" ? "active" : ""} onClick={() => setView("home")}>Home</button>
      <button className={view === "records" ? "active" : ""} onClick={() => setView("records")}>Records</button>
      <button className={view === "graphs" ? "active" : ""} onClick={() => setView("graphs")}>Graphs</button>
      <button className={view === "forecasting" ? "active" : ""} onClick={() => setView("forecasting")}>Forecasting</button>
      <button className="logout" onClick={onLogout}>Logout</button>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [emigrants, setEmigrants] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState("civilStatus");
  const [form, setForm] = useState({});
  const [fields, setFields] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [view, setView] = useState("home"); // NEW: Home / Records / Graphs
  const [summaryBreakdowns, setSummaryBreakdowns] = useState({});
  const [entriesPerPage, setEntriesPerPage] = useState("all");
  const [yearFilter, setYearFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");

  

  // NEW: per-card year filters & counts on Home
  const [summaryYears, setSummaryYears] = useState({
    civilStatus: "", sex: "", age: "", education: "", occupation: "",
    majorCountry: "", allCountries: "", placeOfOrigin: ""
  });
  const [summaryCounts, setSummaryCounts] = useState({
    civilStatus: 0, sex: 0, age: 0, education: 0, occupation: 0,
    majorCountry: 0, allCountries: 0, placeOfOrigin: 0
  });

  const datasetConfigs = {
    civilStatus: {
      label: "Civil Status",
      collection: "civilStatusData",
      fields: [
        "year",
        "single",
        "married",
        "widower",
        "separated",
        "divorced",
        "notReported",
        "total",
      ],
      autoFields: ["single", "married", "widower", "separated", "divorced", "notReported"],
    },
    sex: {
      label: "Sex",
      collection: "sexData",
      fields: ["year", "male", "female", "total", "sexRatio"],
      autoFields: ["male", "female"],
    },
    age: {
      label: "Age",
      collection: "ageData",
      fields: ["year", "ageGroup", "count"],
      autoFields: [],
    },
    education: {
      label: "Education",
      collection: "educationData",
      fields: ["year", "educationalAttainment", "count"],
      autoFields: [],
    },
    occupation: {
      label: "Occupation",
      collection: "occupationData",
      fields: ["year", "occupation", "count"],
      autoFields: [],
    },
    majorCountry: {
      label: "Major Countries of Destination",
      collection: "majorCountryData",
      fields: ["year", "country", "count"],
      autoFields: [],
    },
    allCountries: {
      label: "All Countries of Destination",
      collection: "allCountryData",
      fields: ["year", "country", "count"],
      autoFields: [],
    },
    placeOfOrigin: {
      label: "Place of Origin by Region",
      collection: "originData",
      fields: ["year", "region", "count"],
      autoFields: [],
    },
  };

  const ageGroups = [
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
    "Not Reported /No Response",
  ];

  const educationLevels = [
    "Not of Schooling Age",
    "No Formal Education",
    "Elementary Level",
    "Elementary Graduate",
    "High School Level",
    "High School Graduate",
    "Vocational Level",
    "Vocational Graduate",
    "College Level",
    "College Graduate",
    "Post Graduate Level",
    "Post Graduate",
    "Non-Formal Education",
    "Not Reported / No Response",
  ];

  const majorCountries = [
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
    "OTHERS",
  ];

  const countryList = [
    "ALBANIA", "ANDORRA", "ANGOLA", "ANGUILLA" , "ANTIGUA AND BARBUDA" , "ARGENTINA",  "ARUBA" , "AUSTRALIA", "AUSTRIA",
    "BAHAMAS" ,"BAHRAIN", "BANGLADESH", "BELGIUM", "BERMUDA" , "BOLIVIA" ,  "BOSNIA AND HERZEGOVINA"  , "BRAZIL", "BRITISH VIRGIN ISLANDS" , "BRUNEI DARUSSALAM", "BULGARIA", 
    "CANADA", "CAYMAN ISLANDS" , "CHANNEL ISLAND" , "CHILE", "CHINA (P.R.O.C.)", "COCOS (KEELING) ISLAND" , "COLOMBIA", "COSTA RICA" , "CROATIA", "CYPRUS", "CZECH REPUBLIC",
    "DEMOCRATIC KAMPUCHEA" , "DEMOCRATIC REPUBLIC OF THE CONGO (ZAIRE)" , "DENMARK", "DOMINICAN REPUBLIC" , "ECUADOR","EGYPT", "ESTONIA" , "ETHIOPIA" , 
    "FAROE ISLANDS" , "FALKLAND ISLANDS (MALVINAS)" , "FIJI" , "FINLAND", "FRANCE", "FRENCH POLYNESIA" , "GABON" , "GERMANY", "GHANA" , "GIBRALTAR" , "GREECE", "GREENLAND" , 
    "HONGKONG", "HUNGARY", "ICELAND", "INDIA" , "INDONESIA", "IRAN" , "IRAQ" , "IRELAND", "ISLE OF MAN" , "ISRAEL", "ITALY", "JAPAN", "JORDAN" , "KAZAKHSTAN" , "KIRIBATI",
    "KUWAIT", "LATVIA" , "LEBANON" , "LEICHTENSTEIN", "LESOTHO" , "LIBERIA" , "LIBYA" , "LITHUANIA" , "LUXEMBOURG" , "MACAU" , "MACEDONIA", "MALAYSIA" , "MALDIVES" , "MALTA" , 
    "MARSHALL ISLANDS" , "MAURITIUS" ,"MEXICO", "MIDWAY ISLAND" , "MONACO" , "MOROCCO" , "MYANMAR (BURMA)" , "NAMIBIA" , "NEPAL" , "NETHERLANDS", "NETHERLANDS ANTILLES" ,
    "NEW CALEDONIA" , "NEW ZEALAND", "NIGERIA" , "NORWAY", "OMAN", "PACIFIC ISLANDS" , "PAKISTAN", "PALAU" , "PANAMA", "PAPUA NEW GUINEA" , "PERU" , "POLAND", "PORTUGAL", 
    "PUERTO RICO" , "QATAR", "ROMANIA", "RUSSIAN FEDERATION / USSR", "SAN MARINO", "SAUDI ARABIA", "SEYCHELLES" , "SINGAPORE", "SLOVAK REPUBLIC" , "SLOVENIA", "SOLOMON ISLANDS" ,
    "SOUTH AFRICA", "SOUTH KOREA", "SPAIN", "SRI LANKA" , "SUDAN" , "SWEDEN", "SWITZERLAND", "SYRIA" , "TAIWAN (ROC)", "THAILAND", "TRINIDAD AND TOBAGO" , "TUNISIA" ,
    "TURKEY", "TURKS AND CAICOS ISLANDS" , "UGANDA" , "UKRAINE" , "UNITED ARAB EMIRATES", "UNITED KINGDOM", "UNITED STATES OF AMERICA", "URUGUAY" , "VANUATU" , "VENEZUELA" , 
    "VIETNAM", "WAKE ISLAND", "YEMEN", "YUGOSLAVIA (Serbia & Montenegro)"
  ];

  // 🔐 Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => setUser(currentUser));
    return () => unsubscribe();
  }, []);

  // 🧠 Unified sorting helper for Home + Records
function getSortedData(datasetKey, data, countryList) {
  const sortOrders = {
    age: [
      "14 - Below", "15 - 19", "20 - 24", "25 - 29", "30 - 34", "35 - 39",
      "40 - 44", "45 - 49", "50 - 54", "55 - 59", "60 - 64", "65 - 69",
      "70 - Above", "Not Reported /No Response"
    ],
    education: [
      "Not of Schooling Age", "No Formal Education", "Elementary Level",
      "Elementary Graduate", "High School Level", "High School Graduate",
      "Vocational Level", "Vocational Graduate", "College Level",
      "College Graduate", "Post Graduate Level", "Post Graduate",
      "Non-Formal Education", "Not Reported / No Response"
    ],
    occupation: [
      "Prof'l, Tech'l, & Related Workers",
      "Managerial, Executive, and Administrative Workers",
      "Clerical Workers", "Sales Workers", "Service Workers",
      "Agri, Animal Husbandry, Forestry Workers & Fishermen",
      "Production Process, Transport Equipment Operators, & Laborers",
      "Members of the Armed Forces", "Housewives", "Retirees", "Students",
      "Minors (Below 7 years old)", "Out of School Youth", "Refugees",
      "No Occupation Reported"
    ],
    majorCountry: [
      "USA", "CANADA", "JAPAN", "AUSTRALIA", "ITALY", "NEW ZEALAND",
      "UNITED KINGDOM", "GERMANY", "SOUTH KOREA", "SPAIN", "OTHERS"
    ],
    allCountries: countryList.sort(),
    placeOfOrigin: [
      "Region I - Ilocos Region", "Region II - Cagayan Valley",
      "Region III - Central Luzon", "Region IV A - CALABARZON",
      "Region IV B - MIMAROPA", "Region V - Bicol Region",
      "Region VI - Western Visayas", "Region VII - Central Visayas",
      "Region VIII - Eastern Visayas", "Region IX - Zamboanga Peninsula",
      "Region X - Northern Mindanao", "Region XI - Davao Region",
      "Region XII - SOCCSKSARGEN", "Region XIII - Caraga",
      "Autonomous Region in Muslim Mindanao (ARMM)",
      "Cordillera Administrative Region (CAR)",
      "National Capital Region (NCR)", "Not Reported / No Response"
    ]
  };

  const order = sortOrders[datasetKey];
  if (!order) return data; // nothing to sort

  // Determine key field per dataset
  const key =
    datasetKey === "age" ? "ageGroup" :
    datasetKey === "education" ? "educationalAttainment" :
    datasetKey === "occupation" ? "occupation" :
    (datasetKey === "majorCountry" || datasetKey === "allCountries") ? "country" :
    datasetKey === "placeOfOrigin" ? "region" :
    null;

  if (!key) return data;

  // Sort safely without mutating
  const sorted = [...data].sort((a, b) => {
    const ai = order.indexOf(a[key]);
    const bi = order.indexOf(b[key]);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return sorted;
}


  // 📥 Fetch Data (auto-sort by Year)
  const fetchData = async () => {
    const { collection } = datasetConfigs[selectedDataset];
    const data = await getEmigrants(collection);

    const formatted = data
      .map((d) => {
        const converted = {};
        for (const key in d) {
          // convert numeric values to numbers where possible
          converted[key] = isNaN(Number(d[key])) ? d[key] : Number(d[key]);
        }
        return converted;
      })
      // ✅ Sort by Year (descending: newest first)
      .sort((a, b) => {
        const yearA = Number(a.year) || 0;
        const yearB = Number(b.year) || 0;
        return yearB - yearA;
      });

    setEmigrants(formatted);
  };

  // 📊 Compute summary breakdowns per dataset
const fetchSummaryCounts = async () => {
  const nextBreakdowns = {};

  await Promise.all(
    Object.entries(datasetConfigs).map(async ([key, cfg]) => {
      const rows = await getEmigrants(cfg.collection);
      const y = summaryYears[key];
      const filtered = y ? rows.filter(r => String(r.year) === String(y)) : rows;

      // Prepare breakdown storage
      const breakdown = { total: 0 };

      // Civil Status dataset
      if (key === "civilStatus") {
        for (const f of cfg.autoFields) breakdown[f] = 0;
        filtered.forEach(r => {
          cfg.autoFields.forEach(f => {
            breakdown[f] += Number(r[f]) || 0;
          });
          breakdown.total += Number(r.total) || 0;
        });
      }

      // Sex dataset
      else if (key === "sex") {
        breakdown.male = 0;
        breakdown.female = 0;
        filtered.forEach(r => {
          breakdown.male += Number(r.male) || 0;
          breakdown.female += Number(r.female) || 0;
          breakdown.total += Number(r.total) || 0;
        });
      }

      // Age dataset
      else if (key === "age") {
        const grouped = {};
        filtered.forEach(r => {
          const grp = r.ageGroup?.trim();
          grouped[grp] = (grouped[grp] || 0) + (Number(r.count) || 0);
        });
        grouped.total = Object.values(grouped).reduce((a, b) => a + b, 0);
        nextBreakdowns[key] = grouped;
        return;
      }

      // Education dataset
      else if (key === "education") {
        const grouped = {};
        filtered.forEach(r => {
          const lvl = r.educationalAttainment?.trim();
          grouped[lvl] = (grouped[lvl] || 0) + (Number(r.count) || 0);
        });
        grouped.total = Object.values(grouped).reduce((a, b) => a + b, 0);
        nextBreakdowns[key] = grouped;
        return;
      }

      // Occupation dataset
      else if (key === "occupation") {
        const grouped = {};
        filtered.forEach(r => {
          const job = r.occupation?.trim();
          grouped[job] = (grouped[job] || 0) + (Number(r.count) || 0);
        });
        grouped.total = Object.values(grouped).reduce((a, b) => a + b, 0);
        nextBreakdowns[key] = grouped;
        return;
      }

      // Major / All Countries dataset
      else if (key === "majorCountry" || key === "allCountries") {
        const grouped = {};
        filtered.forEach(r => {
          const country = r.country?.trim();
          grouped[country] = (grouped[country] || 0) + (Number(r.count) || 0);
        });
        grouped.total = Object.values(grouped).reduce((a, b) => a + b, 0);
        nextBreakdowns[key] = grouped;
        return;
      }

      // Place of Origin dataset
      else if (key === "placeOfOrigin") {
        const grouped = {};
        filtered.forEach(r => {
          const region = r.region?.trim();
          grouped[region] = (grouped[region] || 0) + (Number(r.count) || 0);
        });
        grouped.total = Object.values(grouped).reduce((a, b) => a + b, 0);
        nextBreakdowns[key] = grouped;
        return;
      }

      nextBreakdowns[key] = breakdown;
    })
  );

  setSummaryBreakdowns(nextBreakdowns);
};

useEffect(() => {
  if (user) {
    const currentFields = datasetConfigs[selectedDataset].fields;
    setFields(currentFields);
    const initialForm = currentFields.reduce((acc, f) => {
      acc[f] = "";
      return acc;
    }, {});
    setForm(initialForm);
    fetchData();
    fetchSummaryCounts(); // compute Home stats too
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [user, selectedDataset]);

useEffect(() => {
  if (user) fetchSummaryCounts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [summaryYears, user]);



  // 🔑 Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, loginData.email, loginData.password);
    } catch {
      setError("Invalid email or password. Please try again.");
    }
  };

  const handleLogout = async () => await signOut(auth);

  // ➕ Sum Helper
  const sumFields = (form, fieldNames) =>
    fieldNames.reduce((sum, f) => {
      const val = Number(form[f]);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);

  // ➕ Add or Merge Record
  const handleAdd = async () => {
    const { collection: col, autoFields } = datasetConfigs[selectedDataset];
    let newData = { ...form };

    // Clean & normalize numeric values
    for (const key in newData) {
      if (typeof newData[key] === "string") {
        const clean = newData[key].replace(/,/g, "").trim();
        if (clean === "") {
          newData[key] = null;
        } else if (!isNaN(clean)) {
          newData[key] = Number(clean);
        }
      }
    }

    if (newData.year) newData.year = Number(newData.year);

    const all = await getEmigrants(col);
    let existing;

    // Find duplicates per dataset type
    if (selectedDataset === "age") {
      existing = all.find(
        (r) =>
          Number(r.year) === Number(newData.year) &&
          r.ageGroup?.toLowerCase() === newData.ageGroup?.toLowerCase()
      );
    } else if (selectedDataset === "education") {
      existing = all.find(
        (r) =>
          Number(r.year) === Number(newData.year) &&
          r.educationalAttainment?.toLowerCase() ===
            newData.educationalAttainment?.toLowerCase()
      );
    } else if (selectedDataset === "occupation") {
      existing = all.find(
        (r) =>
          Number(r.year) === Number(newData.year) &&
          r.occupation?.toLowerCase() === newData.occupation?.toLowerCase()
      );
    } else if (
      selectedDataset === "majorCountry" ||
      selectedDataset === "allCountries" ||
      selectedDataset === "placeOfOrigin"
    ) {
      existing = all.find(
        (r) =>
          Number(r.year) === Number(newData.year) &&
          (
            r.country?.toLowerCase() === newData.country?.toLowerCase() ||
            r.region?.toLowerCase() === newData.region?.toLowerCase()
          )
      );
    } else {
      existing = all.find((r) => Number(r.year) === Number(newData.year));
    }

    if (existing) {
      const merged = { ...existing };

      for (const key in newData) {
        if (["id", "year"].includes(key)) continue;
        const newVal = newData[key];
        const oldVal = existing[key];

        if (newVal === null || newVal === undefined || newVal === "") {
          merged[key] = oldVal;
        } else if (!isNaN(newVal)) {
          const oldNum = Number(oldVal) || 0;
          merged[key] = oldNum + Number(newVal);
        } else {
          merged[key] = newVal;
        }
      }

      // ✅ Recalculate totals if Civil Status or Sex dataset
      if (selectedDataset === "civilStatus") {
        merged.total =
          (Number(merged.single) || 0) +
          (Number(merged.married) || 0) +
          (Number(merged.widower) || 0) +
          (Number(merged.separated) || 0) +
          (Number(merged.divorced) || 0) +
          (Number(merged.notReported) || 0);
      } else if (selectedDataset === "sex") {
        const male = Number(merged.male) || 0;
        const female = Number(merged.female) || 0;
        merged.total = male + female;
        merged.sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";
      }

      await updateEmigrant(col, existing.id, merged);
    } else {
      // ✅ Auto total for new record (Civil Status or Sex)
      if (selectedDataset === "civilStatus") {
        newData.total =
          (Number(newData.single) || 0) +
          (Number(newData.married) || 0) +
          (Number(newData.widower) || 0) +
          (Number(newData.separated) || 0) +
          (Number(newData.divorced) || 0) +
          (Number(newData.notReported) || 0);
      } else if (selectedDataset === "sex") {
        const male = Number(newData.male) || 0;
        const female = Number(newData.female) || 0;
        newData.total = male + female;
        newData.sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";
      }

      await addEmigrant(col, newData);
    }

    const resetForm = fields.reduce((acc, k) => ({ ...acc, [k]: "" }), {});
    setForm(resetForm);
    fetchData();
  };

  // 🗑 Delete
  const handleDelete = async (id) => {
    const { collection } = datasetConfigs[selectedDataset];
    await deleteEmigrant(collection, id);
    fetchData();
  };

  // ✏️ Edit
  const handleEdit = (record) => {
    setEditingId(record.id);
    setEditForm({ ...record });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleSave = async (id) => {
    const { collection: col } = datasetConfigs[selectedDataset];
    let updated = { ...editForm };

    // 🧹 Clean numeric values
    for (const key in updated) {
      if (typeof updated[key] === "string") {
        const clean = updated[key].replace(/,/g, "").trim();
        if (clean === "") {
          updated[key] = null;
        } else if (!isNaN(clean)) {
          updated[key] = Number(clean);
        }
      }
    }

    // Fetch all records to check duplicates
    const all = await getEmigrants(col);
    let duplicate = null;

    // 🔍 Detect duplicates by dataset type
    if (selectedDataset === "age") {
      duplicate = all.find(
        (r) =>
          r.id !== id &&
          Number(r.year) === Number(updated.year) &&
          r.ageGroup?.toLowerCase() === updated.ageGroup?.toLowerCase()
      );
    } else if (selectedDataset === "education") {
      duplicate = all.find(
        (r) =>
          r.id !== id &&
          Number(r.year) === Number(updated.year) &&
          r.educationalAttainment?.toLowerCase() ===
            updated.educationalAttainment?.toLowerCase()
      );
    } else if (selectedDataset === "occupation") {
      duplicate = all.find(
        (r) =>
          r.id !== id &&
          Number(r.year) === Number(updated.year) &&
          r.occupation?.toLowerCase() === updated.occupation?.toLowerCase()
      );
    } else if (selectedDataset === "majorCountry" || selectedDataset === "allCountries") {
      duplicate = all.find(
        (r) =>
          r.id !== id &&
          Number(r.year) === Number(updated.year) &&
          r.country?.toLowerCase() === updated.country?.toLowerCase()
      );
    } else if (selectedDataset === "placeOfOrigin") {
      duplicate = all.find(
        (r) =>
          r.id !== id &&
          Number(r.year) === Number(updated.year) &&
          r.region?.toLowerCase() === updated.region?.toLowerCase()
      );
    } else {
      // ✅ Generic check — includes Civil Status and Sex
      duplicate = all.find(
        (r) => r.id !== id && Number(r.year) === Number(updated.year)
      );
    }

    // ✅ Recalculate totals before saving
    if (selectedDataset === "civilStatus") {
      updated.total =
        (Number(updated.single) || 0) +
        (Number(updated.married) || 0) +
        (Number(updated.widower) || 0) +
        (Number(updated.separated) || 0) +
        (Number(updated.divorced) || 0) +
        (Number(updated.notReported) || 0);
    } else if (selectedDataset === "sex") {
      const male = Number(updated.male) || 0;
      const female = Number(updated.female) || 0;
      updated.total = male + female;
      updated.sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";
    }

    if (duplicate) {
      // ✅ Merge with duplicate
      const merged = { ...duplicate };

      for (const key in updated) {
        if (
          ["id", "year", "ageGroup", "educationalAttainment", "occupation", "country", "region"].includes(key)
        )
          continue;

        const oldVal = duplicate[key];
        const newVal = updated[key];

        if (newVal === null || newVal === undefined) {
          merged[key] = oldVal;
        } else if (!isNaN(newVal)) {
          const oldNum = Number(oldVal) || 0;
          merged[key] = oldNum + newVal;
        } else {
          merged[key] = newVal;
        }
      }

      // ✅ Recalculate totals/ratios if needed
      if (selectedDataset === "civilStatus") {
        merged.total =
          (Number(merged.single) || 0) +
          (Number(merged.married) || 0) +
          (Number(merged.widower) || 0) +
          (Number(merged.separated) || 0) +
          (Number(merged.divorced) || 0) +
          (Number(merged.notReported) || 0);
      } else if (selectedDataset === "sex") {
        const male = Number(merged.male) || 0;
        const female = Number(merged.female) || 0;
        merged.total = male + female;
        merged.sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";
      }

      // ✅ Update duplicate, safely remove only the original being edited
      await updateEmigrant(col, duplicate.id, merged);
      await deleteEmigrant(col, id);
    } else {
      // ✅ If no duplicate, just update normally
      await updateEmigrant(col, id, updated);
    }

    // ✅ Done
    setEditingId(null);
    setEditForm({});
    await fetchData();
  };

// ======== FILTERING LOGIC ========
const filteredEmigrants = emigrants.filter((e) => {
  const matchYear = !yearFilter || yearFilter === "all" || String(e.year) === String(yearFilter);

  let matchGroup = true;
  if (groupFilter !== "all") {
    if (selectedDataset === "age") matchGroup = e.ageGroup === groupFilter;
    else if (selectedDataset === "education") matchGroup = e.educationalAttainment === groupFilter;
    else if (selectedDataset === "occupation") matchGroup = e.occupation === groupFilter;
    else if (selectedDataset === "majorCountry" || selectedDataset === "allCountries")
      matchGroup = e.country === groupFilter;
    else if (selectedDataset === "placeOfOrigin") matchGroup = e.region === groupFilter;
  }

  return matchYear && matchGroup;
});


// ✅ Sort first (by Year DESC then by group order)
const sortedFiltered = [...filteredEmigrants].sort((a, b) => {
  const yearA = Number(a.year) || 0;
  const yearB = Number(b.year) || 0;

  // Sort by year (newest first)
  if (yearA !== yearB) return yearB - yearA;

  // Secondary sort by dataset-specific order
  const sortOrders = {
    age: [
      "14 - Below", "15 - 19", "20 - 24", "25 - 29", "30 - 34", "35 - 39",
      "40 - 44", "45 - 49", "50 - 54", "55 - 59", "60 - 64", "65 - 69",
      "70 - Above", "Not Reported /No Response"
    ],
    education: [
      "Not of Schooling Age", "No Formal Education", "Elementary Level",
      "Elementary Graduate", "High School Level", "High School Graduate",
      "Vocational Level", "Vocational Graduate", "College Level",
      "College Graduate", "Post Graduate Level", "Post Graduate",
      "Non-Formal Education", "Not Reported / No Response"
    ],
    occupation: [
      "Prof'l, Tech'l, & Related Workers",
      "Managerial, Executive, and Administrative Workers",
      "Clerical Workers", "Sales Workers", "Service Workers",
      "Agri, Animal Husbandry, Forestry Workers & Fishermen",
      "Production Process, Transport Equipment Operators, & Laborers",
      "Members of the Armed Forces", "Housewives", "Retirees", "Students",
      "Minors (Below 7 years old)", "Out of School Youth", "Refugees",
      "No Occupation Reported"
    ],
    majorCountry: [
      "USA", "CANADA", "JAPAN", "AUSTRALIA", "ITALY", "NEW ZEALAND",
      "UNITED KINGDOM", "GERMANY", "SOUTH KOREA", "SPAIN", "OTHERS"
    ],
    allCountries: countryList.sort(),
    placeOfOrigin: [
      "Region I - Ilocos Region", "Region II - Cagayan Valley",
      "Region III - Central Luzon", "Region IV A - CALABARZON",
      "Region IV B - MIMAROPA", "Region V - Bicol Region",
      "Region VI - Western Visayas", "Region VII - Central Visayas",
      "Region VIII - Eastern Visayas", "Region IX - Zamboanga Peninsula",
      "Region X - Northern Mindanao", "Region XI - Davao Region",
      "Region XII - SOCCSKSARGEN", "Region XIII - Caraga",
      "Autonomous Region in Muslim Mindanao (ARMM)",
      "Cordillera Administrative Region (CAR)",
      "National Capital Region (NCR)", "Not Reported / No Response"
    ]
  };

  const order = sortOrders[selectedDataset];
  const key =
    selectedDataset === "age" ? "ageGroup" :
    selectedDataset === "education" ? "educationalAttainment" :
    selectedDataset === "occupation" ? "occupation" :
    (selectedDataset === "majorCountry" || selectedDataset === "allCountries") ? "country" :
    selectedDataset === "placeOfOrigin" ? "region" :
    null;

  if (order && key) {
    const ai = order.indexOf(a[key]);
    const bi = order.indexOf(b[key]);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  }

  return 0;
});

// ✅ Then apply the limit (entries per page)
const displayedEmigrants =
  entriesPerPage === "all"
    ? sortedFiltered
    : sortedFiltered.slice(0, Number(entriesPerPage));



  // 🖥 Render
  if (!user) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h2 className="login-title">Filipino Emigrants Login</h2>
          <p className="login-subtitle">Access your dashboard</p>
          <form onSubmit={handleLogin}>
            <input
              className="login-input"
              type="email"
              placeholder="Email"
              value={loginData.email}
              onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
              required
            />
            <input
              className="login-input"
              type="password"
              placeholder="Password"
              value={loginData.password}
              onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
              required
            />
            <button className="login-button" type="submit">Login</button>
            {error && <p className="login-error">{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Fixed Sidebar (NEW) */}
      <Sidebar view={view} setView={setView} onLogout={handleLogout} />

      {/* Main Dashboard Area */}
      <div className="main-content">
        <h1>Filipino Emigrants Dashboard</h1>

        {/* =========================
            HOME (NEW SUMMARY CARDS)
        ========================== */}
        {view === "home" && (
  <div className="home-dashboard">
    {Object.entries(datasetConfigs).map(([key, cfg]) => {
      const breakdown = summaryBreakdowns[key] || {};
      const years = Array.from(new Set(emigrants.map(r => r.year))).sort((a, b) => b - a);

      return (
        <div className="home-card" key={key}>
          {/* Header */}
          <div className="home-card-header">
            <h3>{cfg.label} Counts</h3>
            <select
              value={summaryYears[key]}
              onChange={(e) =>
                setSummaryYears((prev) => ({ ...prev, [key]: e.target.value }))
              }
            >
              <option value="">Select Year</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Data Boxes */}
          <div className="home-card-body">
            <div className="count-box">
              <span className="label">Total Emigrant:</span>
              <span className="value">
                {(breakdown.total || 0).toLocaleString()}
              </span>
            </div>

            {(() => {
  // define sort order arrays for datasets
  const sortOrders = {
    age: [
      "14 - Below", "15 - 19", "20 - 24", "25 - 29", "30 - 34", "35 - 39",
      "40 - 44", "45 - 49", "50 - 54", "55 - 59", "60 - 64", "65 - 69",
      "70 - Above", "Not Reported /No Response"
    ],
    education: [
      "Not of Schooling Age", "No Formal Education", "Elementary Level",
      "Elementary Graduate", "High School Level", "High School Graduate",
      "Vocational Level", "Vocational Graduate", "College Level",
      "College Graduate", "Post Graduate Level", "Post Graduate",
      "Non-Formal Education", "Not Reported / No Response"
    ],
    occupation: [
      "Prof'l, Tech'l, & Related Workers",
      "Managerial, Executive, and Administrative Workers",
      "Clerical Workers", "Sales Workers", "Service Workers",
      "Agri, Animal Husbandry, Forestry Workers & Fishermen",
      "Production Process, Transport Equipment Operators, & Laborers",
      "Members of the Armed Forces", "Housewives", "Retirees", "Students",
      "Minors (Below 7 years old)", "Out of School Youth", "Refugees",
      "No Occupation Reported"
    ],
    majorCountry: [
      "USA", "CANADA", "JAPAN", "AUSTRALIA", "ITALY", "NEW ZEALAND",
      "UNITED KINGDOM", "GERMANY", "SOUTH KOREA", "SPAIN", "OTHERS"
    ],
    allCountries: countryList.sort(), // use your defined global countryList
    placeOfOrigin: [
      "Region I - Ilocos Region", "Region II - Cagayan Valley",
      "Region III - Central Luzon", "Region IV A - CALABARZON",
      "Region IV B - MIMAROPA", "Region V - Bicol Region",
      "Region VI - Western Visayas", "Region VII - Central Visayas",
      "Region VIII - Eastern Visayas", "Region IX - Zamboanga Peninsula",
      "Region X - Northern Mindanao", "Region XI - Davao Region",
      "Region XII - SOCCSKSARGEN", "Region XIII - Caraga",
      "Autonomous Region in Muslim Mindanao (ARMM)",
      "Cordillera Administrative Region (CAR)",
      "National Capital Region (NCR)", "Not Reported / No Response"
    ]
  };

  // remove total/year keys first
  let entries = Object.entries(breakdown)
    .filter(([k]) => k !== "total" && k !== "year");

  // apply custom sorting if defined
  if (sortOrders[key]) {
    const order = sortOrders[key];
    entries.sort(
      ([a], [b]) => order.indexOf(a) - order.indexOf(b)
    );
  }

  // render boxes
  return entries.map(([k, v]) => (
    <div className="count-box" key={k}>
      <span className="label">{k}:</span>
      <span className="value">{v.toLocaleString()}</span>
    </div>
  ));
})()}

          </div>
        </div>
      );
    })}
  </div>
)}


        {/* =========================
            RECORDS (FORM + CSV) — MOVED HERE
        ========================== */}
        {view === "records" && (
          <>
            <div style={{ marginTop: 20 }}>
              <label>Select Dataset: </label>
              <select value={selectedDataset} onChange={(e) => setSelectedDataset(e.target.value)}>
                {Object.entries(datasetConfigs).map(([key, { label }]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* CSV Uploader (moved from Home to Records) */}
            {selectedDataset === "civilStatus" && <UploadCivilStatusCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "sex" && <UploadSexCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "age" && <UploadAgeCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "education" && <UploadEducationCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "occupation" && <UploadOccupationCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "majorCountry" && <UploadMajorCountryCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "allCountries" && <UploadAllCountriesCSV onUploadSuccess={fetchData} />}
            {selectedDataset === "placeOfOrigin" && <UploadPlaceOfOriginCSV onUploadSuccess={fetchData} />}

            {/* Add/Edit Form */}
            <div style={{ marginTop: 20 }}>
              {fields.map((key) => {
                if (selectedDataset === "age" && key === "ageGroup") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Age Group</option>
                      {ageGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  );
                } else if (selectedDataset === "education" && key === "educationalAttainment") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Educational Attainment</option>
                      {educationLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  );
                } else if (selectedDataset === "occupation" && key === "occupation") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Occupation</option>
                      {[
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
                        "No Occupation Reported",
                      ].map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  );
                } else if (selectedDataset === "majorCountry" && key === "country") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Country</option>
                      {majorCountries.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  );
                } else if (selectedDataset === "allCountries" && key === "country") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Country</option>
                      {countryList.sort().map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  );
                } else if (selectedDataset === "placeOfOrigin" && key === "region") {
                  return (
                    <select
                      key={key}
                      name={key}
                      value={form[key]}
                      onChange={(e) =>
                        setForm({ ...form, [e.target.name]: e.target.value })
                      }
                      style={{ margin: 5 }}
                    >
                      <option value="">Select Region</option>
                      {[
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
                        "Autonomous Region in Muslim Mindanao (ARMM)",
                        "Cordillera Administrative Region (CAR)",
                        "National Capital Region (NCR)",
                        "Not Reported / No Response",
                      ].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  );
                }

                return (
  <input
    key={key}
    name={key}
    placeholder={key}
    value={form[key]}
    onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
    style={{ margin: 5 }}
    readOnly={
      // make total & sexRatio non-editable for Civil Status and Sex datasets
      (selectedDataset === "civilStatus" && key === "total") ||
      (selectedDataset === "sex" && (key === "total" || key === "sexRatio"))
    }
  />
);

              })}
              <button onClick={handleAdd}>Add</button>
            </div>


            

            {/* Table */}
            <h2 style={{ marginTop: 30 }}>{datasetConfigs[selectedDataset].label} Records</h2>

              {/* 📋 Filter Controls (aligned layout) */}
<div
  style={{
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "1.5rem",
    marginTop: "15px",
  }}
>
  {/* Show entries */}
  <div>
    <label style={{ marginRight: "6px" }}>Show:</label>
    <select
      value={entriesPerPage}
      onChange={(e) => setEntriesPerPage(e.target.value)}
      style={{ padding: "5px 10px", borderRadius: "6px" }}
    >
      <option value="all">All</option>
      <option value="5">5</option>
      <option value="10">10</option>
      <option value="25">25</option>
      <option value="50">50</option>
      <option value="100">100</option>
      <option value="150">150</option>
    </select>
  </div>

  {/* Year Filter */}
  <div>
    <label style={{ marginRight: "6px" }}>Filter by Year:</label>
    <select
      value={yearFilter}
      onChange={(e) => setYearFilter(e.target.value)}
      style={{ padding: "5px 10px", borderRadius: "6px" }}
    >
      <option value="all">Show All</option>
      {Array.from(new Set(emigrants.map((e) => e.year)))
        .sort((a, b) => b - a)
        .map((yr) => (
          <option key={yr} value={yr}>
            {yr}
          </option>
        ))}
    </select>
  </div>

  {/* Group Filter */}
  {["age", "education", "occupation", "majorCountry", "allCountries", "placeOfOrigin"].includes(selectedDataset) && (
    <div>
      <label style={{ marginRight: "6px" }}>
        {selectedDataset === "age" && "Filter by Age Group:"}
        {selectedDataset === "education" && "Filter by Educational Attainment:"}
        {selectedDataset === "occupation" && "Filter by Occupation:"}
        {selectedDataset === "majorCountry" && "Filter by Major Country:"}
        {selectedDataset === "allCountries" && "Filter by Country:"}
        {selectedDataset === "placeOfOrigin" && "Filter by Region:"}
      </label>

      <select
        value={groupFilter}
        onChange={(e) => setGroupFilter(e.target.value)}
        style={{ padding: "5px 10px", borderRadius: "6px", minWidth: "180px" }}
      >
        <option value="all">Show All</option>
        {selectedDataset === "age" &&
          ageGroups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        {selectedDataset === "education" &&
          educationLevels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        {selectedDataset === "occupation" &&
          [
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
            "No Occupation Reported",
          ].map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        {selectedDataset === "majorCountry" &&
          majorCountries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        {selectedDataset === "allCountries" &&
          countryList.sort().map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        {selectedDataset === "placeOfOrigin" &&
          [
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
            "Autonomous Region in Muslim Mindanao (ARMM)",
            "Cordillera Administrative Region (CAR)",
            "National Capital Region (NCR)",
            "Not Reported / No Response",
          ].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
      </select>
    </div>
  )}
</div>



            <table border="1" cellPadding="5" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {fields.map((f) => (
                    <th key={f}>{f}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
  {(() => {
    // 🎯 Sorting logic — by Year (DESC) then Group
    const sortOrders = {
      age: [
        "14 - Below", "15 - 19", "20 - 24", "25 - 29", "30 - 34", "35 - 39",
        "40 - 44", "45 - 49", "50 - 54", "55 - 59", "60 - 64", "65 - 69",
        "70 - Above", "Not Reported /No Response"
      ],
      education: [
        "Not of Schooling Age", "No Formal Education", "Elementary Level",
        "Elementary Graduate", "High School Level", "High School Graduate",
        "Vocational Level", "Vocational Graduate", "College Level",
        "College Graduate", "Post Graduate Level", "Post Graduate",
        "Non-Formal Education", "Not Reported / No Response"
      ],
      occupation: [
        "Prof'l, Tech'l, & Related Workers",
        "Managerial, Executive, and Administrative Workers",
        "Clerical Workers", "Sales Workers", "Service Workers",
        "Agri, Animal Husbandry, Forestry Workers & Fishermen",
        "Production Process, Transport Equipment Operators, & Laborers",
        "Members of the Armed Forces", "Housewives", "Retirees", "Students",
        "Minors (Below 7 years old)", "Out of School Youth", "Refugees",
        "No Occupation Reported"
      ],
      majorCountry: [
        "USA", "CANADA", "JAPAN", "AUSTRALIA", "ITALY", "NEW ZEALAND",
        "UNITED KINGDOM", "GERMANY", "SOUTH KOREA", "SPAIN", "OTHERS"
      ],
      allCountries: countryList.sort(),
      placeOfOrigin: [
        "Region I - Ilocos Region", "Region II - Cagayan Valley",
        "Region III - Central Luzon", "Region IV A - CALABARZON",
        "Region IV B - MIMAROPA", "Region V - Bicol Region",
        "Region VI - Western Visayas", "Region VII - Central Visayas",
        "Region VIII - Eastern Visayas", "Region IX - Zamboanga Peninsula",
        "Region X - Northern Mindanao", "Region XI - Davao Region",
        "Region XII - SOCCSKSARGEN", "Region XIII - Caraga",
        "Autonomous Region in Muslim Mindanao (ARMM)",
        "Cordillera Administrative Region (CAR)",
        "National Capital Region (NCR)", "Not Reported / No Response"
      ]
    };

    const order = sortOrders[selectedDataset];
    const key =
      selectedDataset === "age" ? "ageGroup" :
      selectedDataset === "education" ? "educationalAttainment" :
      selectedDataset === "occupation" ? "occupation" :
      (selectedDataset === "majorCountry" || selectedDataset === "allCountries") ? "country" :
      selectedDataset === "placeOfOrigin" ? "region" :
      null;

    // ✅ Sort by Year (DESC) then by Group
    const sortedRecords = [...displayedEmigrants].sort((a, b) => {
      const yearA = Number(a.year) || 0;
      const yearB = Number(b.year) || 0;

      // Primary sort: newer year first
      if (yearA !== yearB) return yearB - yearA;

      // Secondary sort: apply dataset-specific order
      if (order && key) {
        const ai = order.indexOf(a[key]);
        const bi = order.indexOf(b[key]);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      }

      return 0;
    });

    // 🔁 Render rows
    return sortedRecords.map((e) => (
      <tr key={e.id}>
        {fields.map((f) => (
          <td key={f}>
            {editingId === e.id ? (
              // ✅ Editing Mode
              selectedDataset === "age" && f === "ageGroup" ? (
                <select
                  name={f}
                  value={editForm[f]}
                  onChange={(ev) =>
                    setEditForm({ ...editForm, [ev.target.name]: ev.target.value })
                  }
                >
                  {ageGroups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              ) : selectedDataset === "education" && f === "educationalAttainment" ? (
                <select
                  name={f}
                  value={editForm[f]}
                  onChange={(ev) =>
                    setEditForm({ ...editForm, [ev.target.name]: ev.target.value })
                  }
                >
                  {educationLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              ) : selectedDataset === "occupation" && f === "occupation" ? (
                <select
                  name={f}
                  value={editForm[f]}
                  onChange={(ev) =>
                    setEditForm({ ...editForm, [ev.target.name]: ev.target.value })
                  }
                >
                  {[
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
                    "No Occupation Reported",
                  ].map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : selectedDataset === "majorCountry" && f === "country" ? (
                <select name={f} value={editForm[f]} onChange={handleEditChange}>
                  {majorCountries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : selectedDataset === "allCountries" && f === "country" ? (
                <select name={f} value={editForm[f]} onChange={handleEditChange}>
                  {countryList.sort().map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : selectedDataset === "placeOfOrigin" && f === "region" ? (
                <select name={f} value={editForm[f]} onChange={handleEditChange}>
                  {[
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
                    "Autonomous Region in Muslim Mindanao (ARMM)",
                    "Cordillera Administrative Region (CAR)",
                    "National Capital Region (NCR)",
                    "Not Reported / No Response",
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              ) : (
                <input
  type="text"
  name={f}
  value={editForm[f]}
  onChange={handleEditChange}
  style={{ width: "90%" }}
  readOnly={
    (selectedDataset === "civilStatus" && f === "total") ||
    (selectedDataset === "sex" && (f === "total" || f === "sexRatio"))
  }
/>

              )
            ) : (
              e[f]
            )}
          </td>
        ))}
        <td>
          {editingId === e.id ? (
            <>
              <button onClick={() => handleSave(e.id)}>Save</button>
              <button onClick={handleCancel}>Cancel</button>
            </>
          ) : (
            <>
              <button onClick={() => handleEdit(e)}>Edit</button>
              <button onClick={() => handleDelete(e.id)}>Delete</button>
            </>
          )}
        </td>
      </tr>
    ));
  })()}
</tbody>


            </table>
          </>
        )}

        {/* =========================
            GRAPHS
        ========================== */}
        {view === "graphs" && (
  <div className="dashboard">
    <div className="dashboard-header">
      <div className="dataset-selector">
        <label htmlFor="dataset">Select Dataset:</label>
        <select
          id="dataset"
          value={selectedDataset}
          onChange={(e) => setSelectedDataset(e.target.value)}
        >
          {Object.entries(datasetConfigs).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>

    {/* Charts section with consistent margin */}
    <div className="chart-section">
      {selectedDataset === "civilStatus" && <CivilStatusGraph data={emigrants} />}
      {selectedDataset === "sex" && <SexGraph data={emigrants} />}
      {selectedDataset === "age" && <AgeGraph data={emigrants} />}
      {selectedDataset === "education" && <EducationGraph data={emigrants} />}
      {selectedDataset === "occupation" && emigrants.length > 0 && (
        <OccupationGraph data={emigrants} />
      )}
      {selectedDataset === "majorCountry" && emigrants.length > 0 && (
        <MajorCountryGraph data={emigrants} />
      )}
      {selectedDataset === "allCountries" && <AllCountryGraph data={emigrants} />}
      {selectedDataset === "placeOfOrigin" && <PlaceOfOriginGraph data={emigrants} />}
    </div>
  </div>
)}

{/* =========================
    FORECASTING
========================= */}
{view === "forecasting" && <MLForecasting />}

      </div>
    </div>
  );
}

export default App;
