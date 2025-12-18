import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, addDoc, getDocs, updateDoc, doc } from "firebase/firestore";

const UploadMajorCountryCSV = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const collectionName = "majorCountryData";

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleUpload = async () => {
    if (!file) return alert("Please select a CSV file first.");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data;
        let uploadCount = 0;

        // Get all existing records for merge
        const existingSnapshot = await getDocs(collection(db, collectionName));
        const existingData = existingSnapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        for (const row of rows) {
          // ✅ Validate year
          const rawYear = row["YEAR"]?.toString().trim();
          if (!rawYear || isNaN(Number(rawYear)) || Number(rawYear) === 0) {
            console.warn("⏭️ Skipped invalid year row:", row);
            continue;
          }

          const year = Number(rawYear);
          // Iterate through each country column except TOTAL and % Inc.(Dec.)
          for (const key in row) {
            if (key === "YEAR" || key === "TOTAL" || key.includes("%")) continue;

            const country = key.trim();
            const countStr = (row[key] || "").replace(/,/g, "").trim();
            const count = Number(countStr) || 0;

            // Skip if empty or zero
            if (!country || isNaN(count) || count === 0) continue;

            // Check for existing record with same year + country
            const existing = existingData.find(
              (r) =>
                Number(r.year) === year &&
                r.country?.toLowerCase() === country.toLowerCase()
            );

            if (existing) {
              // Merge counts
              const updated = {
                ...existing,
                count: (Number(existing.count) || 0) + count,
              };
              await updateDoc(doc(db, collectionName, existing.id), updated);
            } else {
              // Add new record
              await addDoc(collection(db, collectionName), {
                year,
                country,
                count,
              });
            }

            uploadCount++;
          }
        }

        setMessage(`✅ Uploaded ${uploadCount} new or updated records successfully.`);
        if (onUploadSuccess) onUploadSuccess();
      },
    });
  };

  return (
    <div style={{ marginTop: 20, marginBottom: 10 }}>
      <h3>🌍 Upload Major Countries Dataset CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload}>Upload</button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default UploadMajorCountryCSV;
