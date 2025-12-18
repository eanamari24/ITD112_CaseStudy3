import * as tf from "@tensorflow/tfjs";

// ==========================================================
// NORMALIZATION (4 FEATURES + TOTAL)
// ==========================================================
function normalizeCivil(data) {
  const keys = ["single", "married", "widowed", "divorced", "total"];
  const mins = {};
  const maxs = {};

  keys.forEach((k) => {
    mins[k] = Math.min(...data.map((r) => r[k]));
    maxs[k] = Math.max(...data.map((r) => r[k]));
  });

  const normalized = data.map((r) => ({
    single: (r.single - mins.single) / (maxs.single - mins.single),
    married: (r.married - mins.married) / (maxs.married - mins.married),
    widowed: (r.widowed - mins.widowed) / (maxs.widowed - mins.widowed),
    divorced: (r.divorced - mins.divorced) / (maxs.divorced - mins.divorced),
    total: (r.total - mins.total) / (maxs.total - mins.total),
  }));

  return { normalized, mins, maxs };
}

// ==========================================================
// SLIDING WINDOW DATASET
// ==========================================================
function createCivilDataset(data, lookback, targetKey) {
  const X = [];
  const Y = [];

  for (let i = 0; i < data.length - lookback; i++) {
    const seq = [];

    for (let j = i; j < i + lookback; j++) {
      seq.push([
        data[j].single,
        data[j].married,
        data[j].widowed,
        data[j].divorced,
        data[j].total,
      ]);
    }

    X.push(seq);
    Y.push([data[i + lookback][targetKey]]);
  }

  return { X, Y };
}

// ==========================================================
// TRAIN MODEL
// ==========================================================
export async function trainCivilModel(rawData, seriesKey = "total") {
  if (!rawData.length) {
    alert("No civil dataset found.");
    return;
  }

  const lookback = 3;

  // Normalize
  const { normalized, mins, maxs } = normalizeCivil(rawData);

  // Build dataset
  const { X, Y } = createCivilDataset(normalized, lookback, seriesKey);

  const Xtensor = tf.tensor3d(X);
  const Ytensor = tf.tensor2d(Y);

  // Train/test split
  const split = Math.floor(X.length * 0.8);
  const Xtrain = Xtensor.slice([0, 0, 0], [split, lookback, 5]);
  const Ytrain = Ytensor.slice([0, 0], [split, 1]);

  const Xtest = Xtensor.slice([split, 0, 0], [X.length - split, lookback, 5]);
  const Ytest = Ytensor.slice([split, 0], [Y.length - split, 1]);

  // ==========================================================
  // MODEL BUILDING
  // ==========================================================
  const model = tf.sequential();
  model.add(tf.layers.flatten({ inputShape: [lookback, 5] }));
  model.add(tf.layers.dense({ units: 96, activation: "relu" }));
  model.add(tf.layers.dense({ units: 48, activation: "relu" }));
  model.add(tf.layers.dense({ units: 24, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1 }));

  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "meanSquaredError",
  });

  await model.fit(Xtrain, Ytrain, {
    epochs: 350,
    batchSize: 8,
    shuffle: true,
    verbose: 1,
  });

  // ==========================================================
  // METRICS
  // ==========================================================
  const preds = await model.predict(Xtest).array();
  const actual = await Ytest.array();

  const denorm = (v, key) => v * (maxs[key] - mins[key]) + mins[key];

  const actualVals = actual.map((v) => denorm(v[0], seriesKey));
  const predVals = preds.map((v) => denorm(v[0], seriesKey));
  const errors = predVals.map((p, i) => p - actualVals[i]);

  const mae = errors.reduce((a, b) => a + Math.abs(b), 0) / errors.length;
  const rmse = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / errors.length);
  const mape =
    (errors.reduce((sum, e, i) => sum + Math.abs(e / actualVals[i]), 0) /
      errors.length) *
    100;

  const accuracy = Math.max(0, 100 - mape);

  const metrics = { mae, rmse, mape, accuracy };

  // ==========================================================
  // SAVE FILES (CORRECT EXPORT NAMES)
// ==========================================================
  await model.save("downloads://model"); // <-- FIXED NAME
  saveJSON({ mins, maxs, lookback }, "scaler.json");
  saveJSON(metrics, "metrics.json");
  saveJSON(
    actualVals.map((a, i) => ({
      year: rawData[rawData.length - actualVals.length + i].year,
      actual: a,
      predicted: predVals[i],
      error: predVals[i] - a,
    })),
    "test_results.json"
  );

  alert("Civil Model Training Complete! Move files to /public/ml-model/civil/");
}

function saveJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}
