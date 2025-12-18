import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadAgeCSV = ({ onUploadSuccess }) => {
  const [csvFile, setCsvFile] = useState(null);
  const [message, setMessage] = useState("");

  const validAgeGroups = [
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

  const normalizeText = (txt) =>
    txt ? txt.trim().replace(/\s+/g, " ") : "";

  const handleFileChange = (e) => setCsvFile(e.target.files[0]);

  const handleUpload = async () => {
    if (!csvFile) {
      alert("Please select a CSV file first.");
      return;
    }

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const raw = results.data;
        if (!raw.length) {
          setMessage("❌ CSV is empty.");
          return;
        }

        // Detect year columns automatically
        const headers = Object.keys(raw[0]).map((h) => h.trim());
        const yearCols = headers.filter((h) => /^\d{4}$/.test(h));
        const ageCol =
          headers.find(
            (h) =>
              h.toLowerCase().includes("age") &&
              h.toLowerCase().includes("group")
          ) || headers[0];

        // Convert pivoted table to flat list
        const formattedData = [];
        raw.forEach((row) => {
          const ageGroupRaw = normalizeText(row[ageCol]);
          const matchedAgeGroup =
            validAgeGroups.find(
              (g) =>
                g.toLowerCase().replace(/\s+/g, "") ===
                ageGroupRaw.toLowerCase().replace(/\s+/g, "")
            ) || ageGroupRaw;

          yearCols.forEach((year) => {
            const val = row[year];
            const count = val
              ? Number(val.toString().replace(/,/g, "").trim())
              : 0;
            if (count > 0 && matchedAgeGroup) {
              formattedData.push({
                year: Number(year),
                ageGroup: matchedAgeGroup,
                count,
              });
            }
          });
        });

        if (formattedData.length === 0) {
          setMessage("⚠️ No valid rows found. Please check CSV format.");
          return;
        }

        const collectionName = "ageData";
        const colRef = collection(db, collectionName);
        const existingDocs = await getDocs(colRef);
        const existingData = existingDocs.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        let addedCount = 0;
        let updatedCount = 0;

        for (const record of formattedData) {
          const existing = existingData.find(
            (r) =>
              Number(r.year) === Number(record.year) &&
              r.ageGroup === record.ageGroup
          );

          if (existing) {
            const updatedCountVal =
              (Number(existing.count) || 0) + (Number(record.count) || 0);

            await updateDoc(doc(db, collectionName, existing.id), {
              ...existing,
              count: updatedCountVal,
            });
            updatedCount++;
          } else {
            await addDoc(colRef, record);
            addedCount++;
          }
        }

        setMessage(
          `✅ Uploaded ${addedCount} new and updated ${updatedCount} records successfully.`
        );
        onUploadSuccess?.();
      },
      error: (err) => {
        console.error("Error parsing CSV:", err);
        setMessage("❌ Failed to parse CSV file. Please check the format.");
      },
    });
  };

  return (
    <div
      style={{
        marginTop: 20,
        padding: 10,
        border: "1px solid #ccc",
        borderRadius: 8,
      }}
    >
      <h3>📤 Upload Age Dataset CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload} style={{ marginLeft: 10 }}>
        Upload
      </button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default UploadAgeCSV;
