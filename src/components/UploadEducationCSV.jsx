import React, { useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";

const UploadEducationCSV = ({ onUploadSuccess }) => {
  const [csvFile, setCsvFile] = useState(null);
  const [message, setMessage] = useState("");

  // 🎓 Valid educational attainment levels
  const validAttainments = [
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
          setMessage("❌ No data found in the CSV file.");
          return;
        }

        // Normalize header to detect "EDUCATIONAL ATTAINMENT"
        const firstRowKeys = Object.keys(data[0]).map((k) =>
          k.replace(/\uFEFF/g, "").trim()
        );
        const firstKey =
          firstRowKeys.find((k) =>
            k.toLowerCase().includes("educational attainment")
          ) || firstRowKeys[0];

        if (!firstKey) {
          setMessage("❌ Could not detect 'EDUCATIONAL ATTAINMENT' column.");
          console.error("Headers found:", firstRowKeys);
          return;
        }

        // Convert horizontal data to vertical format
        let formattedRecords = [];
        data.forEach((row) => {
          const attainment = row[firstKey]?.trim();
          if (!attainment) return;

          // Validate against valid attainment list
          if (
            !validAttainments.some(
              (a) => a.toLowerCase() === attainment.toLowerCase()
            )
          ) {
            console.warn(`⏭️ Skipped invalid attainment: ${attainment}`);
            return;
          }

          // Convert columns (year → count)
          Object.entries(row).forEach(([key, value]) => {
            if (key === firstKey) return;
            const year = parseInt(key.trim());
            const count = Number(value?.toString().replace(/,/g, "")) || 0;

            if (!isNaN(year) && count > 0) {
              formattedRecords.push({
                year,
                educationalAttainment: attainment,
                count,
              });
            }
          });
        });

        if (formattedRecords.length === 0) {
          setMessage("⚠️ No valid records found after processing CSV.");
          return;
        }

        try {
          const colRef = collection(db, "educationData");
          const existingDocs = await getDocs(colRef);
          const existingData = existingDocs.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));

          let added = 0;
          let merged = 0;

          // 🔁 Merge Logic (same year + attainment → add count)
          for (const record of formattedRecords) {
            const { year, educationalAttainment, count } = record;

            const existing = existingData.find(
              (r) =>
                Number(r.year) === Number(year) &&
                r.educationalAttainment?.toLowerCase() ===
                  educationalAttainment.toLowerCase()
            );

            if (existing) {
              const updatedCount =
                (Number(existing.count) || 0) + (Number(count) || 0);

              await updateDoc(doc(db, "educationData", existing.id), {
                count: updatedCount,
              });
              merged++;
            } else {
              await addDoc(colRef, record);
              added++;
            }
          }

          setMessage(
            `✅ Upload complete! ${added} new and ${merged} merged records.`
          );
          console.log(`✅ Added: ${added}, 🔁 Merged: ${merged}`);
          onUploadSuccess();
        } catch (error) {
          console.error("❌ Firestore error:", error);
          setMessage("❌ Upload failed. Check console for details.");
        }
      },
      error: (err) => {
        console.error("❌ CSV parse error:", err);
        setMessage("❌ Failed to parse CSV. Please check the file format.");
      },
    });
  };

  return (
    <div style={{ marginTop: 20 }}>
      <h3>📘 Upload Education Dataset CSV</h3>
      <input type="file" accept=".csv" onChange={handleFileChange} />
      <button onClick={handleUpload}>Upload</button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default UploadEducationCSV;
