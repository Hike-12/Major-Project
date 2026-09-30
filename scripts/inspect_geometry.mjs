import { readFileSync } from "fs";

function parseCSV(text) {
  const lines = [];
  let line = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        line.push(field);
        field = "";
      } else if (ch === "\n" || (ch === "\r" && text[i + 1] === "\n")) {
        line.push(field);
        field = "";
        if (line.length > 1 || line[0] !== "") lines.push(line);
        line = [];
        if (ch === "\r") i++;
      } else {
        field += ch;
      }
    }
  }
  if (field || line.length) {
    line.push(field);
    lines.push(line);
  }
  return lines;
}

const raw = readFileSync("slum_clusters_with_geometry.csv", "utf-8");
const parsed = parseCSV(raw);
const header = parsed[0].map((h) => h.trim());
const rows = parsed.slice(1).map((row) => {
  const obj = {};
  header.forEach((h, i) => (obj[h] = row[i] ? row[i].trim() : ""));
  return obj;
});

let matched = 0;
let unmatched = 0;
let geometryTypes = new Set();
let sampleGeometry = null;

for (const row of rows) {
  if (row.geometry && row.geometry.trim() !== "") {
    matched++;
    try {
      const geojson = JSON.parse(row.geometry);
      geometryTypes.add(geojson.type);
      if (!sampleGeometry) sampleGeometry = geojson;
    } catch (e) {
      console.error("Invalid geometry JSON in row:", row.cluster_id);
    }
  } else {
    unmatched++;
  }
}

console.log("Total records:", rows.length);
console.log("Matched (with geometry):", matched);
console.log("Unmatched (without geometry):", unmatched);
console.log("Geometry types found:", Array.from(geometryTypes).join(", "));
console.log("Sample geometry:", JSON.stringify(sampleGeometry).substring(0, 200) + "...");
