import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const registryPath = path.join(rootDir, "packages/config/src/screens-registry.ts");
const outputPath = path.join(rootDir, "docs/screens.xlsx");

const source = fs.readFileSync(registryPath, "utf8");
const arrayMatch = source.match(/export const SCREENS_REGISTRY:[^=]*=\s*(\[[\s\S]*\]);/);

if (!arrayMatch) {
  throw new Error("Could not parse SCREENS_REGISTRY from packages/config/src/screens-registry.ts");
}

// Evaluate only the literal array inside a restricted Function scope
const screens = new Function(`return ${arrayMatch[1]}`)();

const rows = screens.map((s) => ({
  ID: s.id,
  Surface: s.surface,
  Module: s.module,
  Route: s.route,
  Title: s.title,
  Phase: s.phase,
  Built: s.built ? "YES" : "NO",
  "All 4 States Done": s.fourStatesDone ? "YES" : "NO",
  "Responsive Checked": s.responsiveChecked ? "YES" : "NO",
  "Accessibility Checked": s.accessibilityChecked ? "YES" : "NO",
  "Translations Wired": s.translationsWired ? "YES" : "NO",
  Notes: s.notes ?? "",
}));

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(rows);
ws["!cols"] = [
  { wch: 20 },
  { wch: 16 },
  { wch: 18 },
  { wch: 34 },
  { wch: 28 },
  { wch: 10 },
  { wch: 8 },
  { wch: 18 },
  { wch: 18 },
  { wch: 20 },
  { wch: 18 },
  { wch: 30 },
];
XLSX.utils.book_append_sheet(wb, ws, "Screens");

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
XLSX.writeFile(wb, outputPath);
console.log(`Generated ${outputPath} with ${rows.length} screen rows.`);
