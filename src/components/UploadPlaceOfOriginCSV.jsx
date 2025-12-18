import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadPlaceOfOriginCSV = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setStatus("⚠️ Please select a CSV file first.");
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const data = results.data;
        const colRef = collection(db, "originData");

        // Get existing records
        const existingSnap = await getDocs(colRef);
        const existing = existingSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        let added = 0;

        // Loop through each row (region)
        for (const row of data) {
          const region = row["REGION"]?.trim();
          if (!region) continue;

          // Loop through all year columns
          for (const [key, value] of Object.entries(row)) {
            const year = Number(key);
            if (!year || key.toUpperCase() === "REGION") continue;

            const cleanValue = value?.toString().replace(/,/g, "").trim();
            const count =
              cleanValue === "" || cleanValue === undefined
                ? null
                : Number(cleanValue) || 0;

            // Skip rows with no valid count
            if (count === null) continue;

            const duplicate = existing.find(
              (e) =>
                Number(e.year) === year &&
                e.region?.toLowerCase() === region.toLowerCase()
            );

            // Merge duplicate entries
            if (duplicate) {
              const newCount = (Number(duplicate.count) || 0) + count;
              await updateDoc(doc(db, "originData", duplicate.id), {
                count: newCount,
              });
            } else {
              await addDoc(colRef, { year, region, count });
            }

            added++;
          }
        }

        setStatus(`✅ Uploaded or merged ${added} records successfully.`);
        onUploadSuccess();
      },
      error: (err) => {
        console.error(err);
        setStatus("❌ Error reading CSV file.");
      },
    });
  };

  return (
    <div style={{ marginTop: 20 }}>
      <h3>📤 Upload Place of Origin CSV</h3>
      <input
        type="file"
        accept=".csv"
        onChange={(e) => setFile(e.target.files[0])}
      />
      <button onClick={handleUpload} style={{ marginLeft: 10 }}>
        Upload
      </button>
      <p>{status}</p>
    </div>
  );
};

export default UploadPlaceOfOriginCSV;
