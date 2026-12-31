import React, { useState } from "react";
import results from "./results.json";

const unique = (field) => [...new Set(results.map((row) => row[field]))];
const format = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function rate(count, total) {
  return total === 0 ? "N/A" : format.format(count / total);
}

// Show the denominators so a strong score on a small sample is easy to spot.
export default function ModeComparison() {
  const [sample, setSample] = useState("Held-out lines");
  const [category, setCategory] = useState("Application");
  const rows = results.filter(
    (row) => row.sample === sample && row.category === category,
  );

  return (
    <section aria-label="Compare log detection modes">
      <label>
        Evaluation set{" "}
        <select value={sample} onChange={(e) => setSample(e.target.value)}>
          {unique("sample").map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>{" "}
      <label>
        Category{" "}
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {unique("category").map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <table>
        <caption aria-live="polite">
          {category} · {sample}
        </caption>
        <thead>
          <tr>
            <th scope="col">Mode</th>
            <th scope="col">Missed positives</th>
            <th scope="col">Recall</th>
            <th scope="col">False alarms</th>
            <th scope="col">False positive rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ mode, tp, fn, tn, fp }) => (
            <tr key={mode}>
              <th scope="row">{mode}</th>
              <td>
                {fn} of {tp + fn}
              </td>
              <td>{rate(tp, tp + fn)}</td>
              <td>
                {fp} of {tn + fp}
              </td>
              <td>{rate(fp, tn + fp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
