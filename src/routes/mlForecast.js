const express = require("express");
const router = express.Router();
const tf = require("@tensorflow/tfjs-node");
const path = require("path");
const fs = require("fs");
const { getSexData } = require("../services/emigrantsService");

// Load scaler.json
function loadScaler() {
  const file = path.join(__dirname, "../ml_models/sex/scaler.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// Load model.json
async function loadModel() {
  const file = "file://" + path.join(__dirname, "../ml_models/sex/model.json");
  return await tf.loadLayersModel(file);
}

router.get("/forecast", async (req, res) => {
  try {
    const { series, years } = req.query;

    if (!series || !years) {
      return res.status(400).json({ error: "Missing series or years parameter" });
    }

    // 1. Load data
    const rows = await getSexData();
    const values = rows.map((r) =>
      series === "male" ? r.male :
      series === "female" ? r.female :
      r.total
    );

    // 2. Load scaler
    const scaler = loadScaler();
    const min = scaler.min;
    const max = scaler.max;
    const range = max - min || 1;
    const normSeries = values.map(v => (v - min) / range);

    // 3. Load model
    const model = await loadModel();
    const lookback = scaler.lookback; // stored during training

    let window = normSeries.slice(-lookback);
    const lastYear = rows[rows.length - 1].year;

    const points = [];

    for (let i = 1; i <= years; i++) {
      const x = tf.tensor2d([window]);
      const output = model.predict(x);
      const arr = await output.array();
      const predNorm = arr[0][0];

      const predValue = predNorm * range + min;

      points.push({
        year: lastYear + i,
        value: predValue < 0 ? 0 : predValue,
      });

      window = [...window.slice(1), predNorm];

      x.dispose();
      output.dispose();
    }

    return res.json({ points });

  } catch (err) {
    console.error("FORECAST ERROR:", err);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
