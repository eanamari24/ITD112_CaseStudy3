// src/ml/trainSexModel.js
import * as tf from "@tensorflow/tfjs";

// ---------------------------------------------------------
// MULTIVARIATE NORMALIZATION (male, female, total)
// ---------------------------------------------------------
function normalizeMultivariate(data) {
  const keys = ["male", "female", "total"];
  const mins = {};
  const maxs = {};

  keys.forEach(k => {
    mins[k] = Math.min(...data.map(r => r[k]));
    maxs[k] = Math.max(...data.map(r => r[k]));
  });

  const normalized = data.map(r => ({
    male:   (r.male   - mins.male)   / ((maxs.male   - mins.male)   || 1),
    female: (r.female - mins.female) / ((maxs.female - mins.female) || 1),
    total:  (r.total  - mins.total)  / ((maxs.total  - mins.total)  || 1),
  }));

  return { normalized, mins, maxs };
}

// ---------------------------------------------------------
// MULTIVARIATE LOOKBACK DATASET
// ---------------------------------------------------------
function createMultivariateDataset(data, lookback, targetKey) {
  const X = [];
  const Y = [];

  for (let i = 0; i < data.length - lookback; i++) {
    const window = [];

    for (let j = i; j < i + lookback; j++) {
      window.push([
        data[j].male,
        data[j].female,
        data[j].total,
      ]);
    }

    X.push(window); // [lookback, 3]
    Y.push([data[i + lookback][targetKey]]);
  }

  return { X, Y };
}

// ---------------------------------------------------------
// TRAIN MULTIVARIATE MLP MODEL (FIXED)
// ---------------------------------------------------------
export async function trainSexModel(rawData, seriesKey = "total") {
  if (rawData.length < 10) {
    alert("Not enough data for training.");
    return;
  }

  const lookback = 3; // 🔧 slightly longer memory improves stability

  // 1. Normalize
  const { normalized, mins, maxs } = normalizeMultivariate(rawData);

  // 2. Dataset
  const { X, Y } = createMultivariateDataset(
    normalized,
    lookback,
    seriesKey
  );

  const Xtensor = tf.tensor3d(X);
  const Ytensor = tf.tensor2d(Y);

  // 3. Train/Test Split (80/20)
  const split = Math.floor(X.length * 0.8);

  const Xtrain = Xtensor.slice([0, 0, 0], [split, lookback, 3]);
  const Ytrain = Ytensor.slice([0, 0], [split, 1]);

  const Xtest = Xtensor.slice(
    [split, 0, 0],
    [X.length - split, lookback, 3]
  );
  const Ytest = Ytensor.slice([split, 0], [Y.length - split, 1]);

  // ---------------------------------------------------------
  // IMPROVED MODEL (SMALL DATA OPTIMIZED)
  // ---------------------------------------------------------
  const model = tf.sequential();
  model.add(tf.layers.flatten({ inputShape: [lookback, 3] }));
  model.add(tf.layers.dense({ units: 128, activation: "relu" }));
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(tf.layers.dense({ units: 32, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1 }));

  model.compile({
    optimizer: tf.train.adam(0.003),
    loss: "meanSquaredError",
  });

  console.log("Training model...");
  await model.fit(Xtrain, Ytrain, {
    epochs: 150,          // 🔧 reduced to prevent overfitting
    batchSize: 4,
    shuffle: true,
    validationSplit: 0.2, // 🔧 critical for generalization
    verbose: 1,
  });
  console.log("Training complete!");

  // ---------------------------------------------------------
  // TEST PREDICTION
  // ---------------------------------------------------------
  const preds = model.predict(Xtest);
  const predVals = await preds.array();
  const actualVals = await Ytest.array();

  const denorm = (v, k) =>
    v * (maxs[k] - mins[k]) + mins[k];

  const actual = actualVals.map(v => denorm(v[0], seriesKey));
  const predicted = predVals.map(v => denorm(v[0], seriesKey));
  const errors = actual.map((a, i) => predicted[i] - a);

  // ---------------------------------------------------------
  // METRICS (SAFE + STABLE)
  // ---------------------------------------------------------
  const mae =
    errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length;

  const rmse = Math.sqrt(
    errors.reduce((s, e) => s + e * e, 0) / errors.length
  );

  const mape =
    actual.reduce((s, a, i) => {
      if (a === 0) return s; // 🔧 safe MAPE
      return s + Math.abs(errors[i] / a);
    }, 0) / actual.length * 100;

  const meanActual =
    actual.reduce((s, a) => s + a, 0) / actual.length;

  const ssRes = errors.reduce((s, e) => s + e * e, 0);
  const ssTot = actual.reduce(
    (s, a) => s + (a - meanActual) ** 2,
    0
  );

  const r2 = 1 - ssRes / ssTot;
  const accuracy = Math.max(0, 100 - mape); // 🔧 bounded

  // ---------------------------------------------------------
  // EXPORT MODEL + FILES
  // ---------------------------------------------------------
  await model.save("downloads://model");

  downloadJSON(
    { mins, maxs, lookback },
    "scaler.json"
  );

  downloadJSON(
    { mae, rmse, mape, r2, accuracy },
    "metrics.json"
  );

  // ---------------------------------------------------------
  // TEST RESULTS FILE
  // ---------------------------------------------------------
  const startIndex = rawData.length - actual.length;

  const testResults = actual.map((a, i) => ({
    year: rawData[startIndex + i].year,
    actual: a,
    predicted: predicted[i],
    error: predicted[i] - a,
  }));

  downloadJSON(testResults, "test_results.json");

  alert(
    "Training complete!\n\nMove model.json, weights.bin, scaler.json, metrics.json, and test_results.json to:\npublic/ml-model/sex/"
  );

  tf.dispose([Xtensor, Ytensor, preds]);
}

// ---------------------------------------------------------
// Helper: JSON Download
// ---------------------------------------------------------
function downloadJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], {
    type: "application/json",
  });

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}
