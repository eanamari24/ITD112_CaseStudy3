import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadSexCSV = ({ onUploadSuccess }) => {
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
        const parsedData = results.data.map((row) => {
          const cleanedRow = {};
          for (const key in row) {
            const cleanKey = key.trim().toLowerCase().replace(/\*/g, "");
            cleanedRow[cleanKey] = row[key];
          }

          const male = Number((cleanedRow["male"] || "0").replace(/,/g, "").trim()) || 0;
          const female = Number((cleanedRow["female"] || "0").replace(/,/g, "").trim()) || 0;

          const total = male + female;
          const sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";

          return {
            year: Number(cleanedRow["year"]) || "",
            male,
            female,
            total,
            sexRatio,
          };
        });

        const colRef = collection(db, "sexData");
        const existingDocs = await getDocs(colRef);
        const existingData = existingDocs.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        let processedCount = 0;

        for (const row of parsedData) {
          if (!row.year) continue;

          const existing = existingData.find((r) => Number(r.year) === Number(row.year));

          if (existing) {
            const merged = { ...existing };

            // ✅ Merge numeric values
            merged.male = (Number(existing.male) || 0) + (Number(row.male) || 0);
            merged.female = (Number(existing.female) || 0) + (Number(row.female) || 0);

            // ✅ Recalculate totals and sex ratio
            merged.total = merged.male + merged.female;
            merged.sexRatio =
              merged.female > 0
                ? `${Math.round((merged.male / merged.female) * 100)}M/100F`
                : "";

            await updateDoc(doc(db, "sexData", existing.id), merged);
          } else {
            // New record
            const male = Number(row.male) || 0;
            const female = Number(row.female) || 0;
            const total = male + female;
            const sexRatio = female > 0 ? `${Math.round((male / female) * 100)}M/100F` : "";

            await addDoc(colRef, {
              ...row,
              male,
              female,
              total,
              sexRatio,
            });
          }

          processedCount++;
        }

        setMessage(`✅ Successfully processed ${processedCount} record(s) to 'sexData'.`);
        if (onUploadSuccess) onUploadSuccess();
      },
    });
  };

  return (
    <div style={{ marginTop: 20, marginBottom: 20 }}>
      <h3>📂 Upload Sex CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload} style={{ marginLeft: 8 }}>
        Upload
      </button>
      {message && <p style={{ color: "green", marginTop: 10 }}>{message}</p>}
    </div>
  );
};

export default UploadSexCSV;
