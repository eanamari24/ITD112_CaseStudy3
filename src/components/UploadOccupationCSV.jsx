import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadOccupationCSV = ({ onUploadSuccess }) => {
  const [csvFile, setCsvFile] = useState(null);
  const [message, setMessage] = useState("");

  const validOccupations = [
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
  ];

  const handleFileChange = (e) => setCsvFile(e.target.files[0]);

  const handleUpload = async () => {
    if (!csvFile) {
      setMessage("⚠️ Please select a CSV file first.");
      return;
    }

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      encoding: "UTF-8",
      complete: async (results) => {
        const data = results.data;
        console.log("📄 Parsed CSV:", data);

        if (!data || data.length === 0) {
          setMessage("❌ No data found in CSV.");
          return;
        }

        // Find first column key (Occupation)
        const firstRowKeys = Object.keys(data[0]).map((k) =>
          k.replace(/\uFEFF/g, "").trim()
        );
        const firstKey =
          firstRowKeys.find((k) =>
            k.toLowerCase().includes("occupation")
          ) || firstRowKeys[0];

        if (!firstKey) {
          setMessage("❌ Could not detect the 'MAJOR OCCUPATION GROUP' column.");
          console.error("Detected headers:", firstRowKeys);
          return;
        }

        // Convert horizontal → vertical structure
        let formattedRecords = [];
        data.forEach((row) => {
          const occupation = row[firstKey]?.trim();
          if (!occupation) return;

          // Skip if not a valid occupation
          if (
            !validOccupations.some(
              (o) => o.toLowerCase() === occupation.toLowerCase()
            )
          ) {
            console.warn(`⏭️ Skipped invalid occupation: ${occupation}`);
            return;
          }

          Object.entries(row).forEach(([key, value]) => {
            if (key === firstKey) return;
            const year = parseInt(key.trim());
            const count = Number(value?.toString().replace(/,/g, "")) || 0;

            if (!isNaN(year) && count > 0) {
              formattedRecords.push({
                year,
                occupation,
                count,
              });
            }
          });
        });

        if (formattedRecords.length === 0) {
          setMessage("⚠️ No valid occupation data found in CSV.");
          return;
        }

        try {
          const colRef = collection(db, "occupationData");
          const existingDocs = await getDocs(colRef);
          const existing = existingDocs.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));

          let added = 0;
          let merged = 0;

          // 🔁 Merge Logic
          for (const record of formattedRecords) {
            const { year, occupation, count } = record;
            const existingRec = existing.find(
              (r) =>
                Number(r.year) === Number(year) &&
                r.occupation?.toLowerCase() === occupation.toLowerCase()
            );

            if (existingRec) {
              const updatedCount =
                (Number(existingRec.count) || 0) + (Number(count) || 0);
              await updateDoc(doc(db, "occupationData", existingRec.id), {
                count: updatedCount,
              });
              merged++;
            } else {
              await addDoc(colRef, record);
              added++;
            }
          }

          setMessage(
            `✅ Upload successful! ${added} new, ${merged} merged records.`
          );
          console.log(`✅ Added: ${added}, 🔁 Merged: ${merged}`);
          onUploadSuccess();
        } catch (err) {
          console.error("❌ Firestore upload error:", err);
          setMessage("❌ Upload failed. Check console for details.");
        }
      },
      error: (err) => {
        console.error("❌ CSV parsing error:", err);
        setMessage("❌ Failed to read CSV file.");
      },
    });
  };

  return (
    <div style={{ marginTop: 20 }}>
      <h3>💼 Upload Occupation Dataset CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload}>Upload</button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default UploadOccupationCSV;
