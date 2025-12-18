import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, addDoc, getDocs, updateDoc, doc } from "firebase/firestore";

const UploadAllCountriesCSV = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const collectionName = "allCountryData";

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleUpload = async () => {
    if (!file) return alert("Please select a CSV file first.");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        console.log("Parsed headers:", results.meta.fields);
        console.log("First row sample:", results.data[0]);

        const rows = results.data;
        let uploadCount = 0;

        // Fetch existing data for merge checks
        const existingSnap = await getDocs(collection(db, collectionName));
        const existingData = existingSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        for (const row of rows) {
          // Detect country header dynamically
          const countryKey = Object.keys(row).find(
            (k) => k.trim().toLowerCase() === "country"
          );
          const country = row[countryKey]?.trim();
          if (!country) continue;

          for (const key in row) {
            if (key === countryKey || !key.trim()) continue;

            const year = Number(key.trim());
            if (isNaN(year) || year === 0) continue;

            const rawValue = row[key]?.toString().replace(/,/g, "").trim();
            let count = null;

            if (rawValue === "" || rawValue === undefined) {
              count = null;
            } else if (!isNaN(Number(rawValue))) {
              count = Number(rawValue);
            }

            if (count === null) continue;

            // Merge logic (same year + same country)
            const existing = existingData.find(
              (r) =>
                Number(r.year) === year &&
                r.country?.toLowerCase() === country.toLowerCase()
            );

            if (existing) {
              const merged = {
                ...existing,
                count: (Number(existing.count) || 0) + count,
              };
              await updateDoc(doc(db, collectionName, existing.id), merged);
            } else {
              await addDoc(collection(db, collectionName), {
                year,
                country,
                count,
              });
            }

            uploadCount++;
          }
        }

        setMessage(`✅ Uploaded or merged ${uploadCount} records successfully.`);
        if (onUploadSuccess) onUploadSuccess();
      },
      error: (err) => {
        console.error("CSV parse error:", err);
        setMessage("❌ Failed to read CSV. Check formatting.");
      },
    });
  };

  return (
    <div style={{ marginTop: 20 }}>
      <h3>🌍 Upload All Countries Dataset CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload}>Upload</button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default UploadAllCountriesCSV;
