import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadCivilStatusCSV = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("⚠️ Please select a CSV file first.");
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const parsedData = results.data.map((row) => ({
          year: Number(row["Year"]) || "",
          single: row["Single"] ? Number(row["Single"].replace(/,/g, "").trim()) : 0,
          married: row["Married"] ? Number(row["Married"].replace(/,/g, "").trim()) : 0,
          widower: row["Widower"] ? Number(row["Widower"].replace(/,/g, "").trim()) : 0,
          separated: row["Separated"] ? Number(row["Separated"].replace(/,/g, "").trim()) : 0,
          divorced: row["Divorced"] ? Number(row["Divorced"].replace(/,/g, "").trim()) : 0,
          notReported: row["Not Reported"]
            ? Number(row["Not Reported"].replace(/,/g, "").trim())
            : 0,
        }));

        const colRef = collection(db, "civilStatusData");
        const existingDocs = await getDocs(colRef);
        const existingData = existingDocs.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        let processedCount = 0;

        for (const row of parsedData) {
          if (!row.year) continue;

          const existing = existingData.find(
            (r) => Number(r.year) === Number(row.year)
          );

          if (existing) {
            // Merge with existing record
            const merged = { ...existing };
            for (const key of [
              "single",
              "married",
              "widower",
              "separated",
              "divorced",
              "notReported",
            ]) {
              const oldVal = Number(existing[key]) || 0;
              const newVal = Number(row[key]) || 0;
              merged[key] = oldVal + newVal;
            }

            // ✅ Auto-calculate total after merging
            merged.total =
              (merged.single || 0) +
              (merged.married || 0) +
              (merged.widower || 0) +
              (merged.separated || 0) +
              (merged.divorced || 0) +
              (merged.notReported || 0);

            await updateDoc(doc(db, "civilStatusData", existing.id), merged);
          } else {
            // New record
            const total =
              (row.single || 0) +
              (row.married || 0) +
              (row.widower || 0) +
              (row.separated || 0) +
              (row.divorced || 0) +
              (row.notReported || 0);

            await addDoc(colRef, { ...row, total });
          }

          processedCount++;
        }

        setMessage(
          `✅ Successfully processed ${processedCount} record(s) and updated Civil Status data.`
        );
        if (onUploadSuccess) onUploadSuccess();
      },
    });
  };

  return (
    <div style={{ marginTop: 20, marginBottom: 20 }}>
      <h3>📂 Upload Civil Status CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload} style={{ marginLeft: 8 }}>
        Upload
      </button>
      {message && <p style={{ color: "green", marginTop: 10 }}>{message}</p>}
    </div>
  );
};

export default UploadCivilStatusCSV;
