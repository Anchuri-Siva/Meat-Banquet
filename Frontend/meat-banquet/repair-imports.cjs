
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const SRC = path.join(ROOT, "src");
const WRITE = process.argv.includes("--write");

const extensions = [
  ".js", ".jsx", ".ts", ".tsx",
  ".json", ".css", ".scss", ".png",
  ".jpg", ".jpeg", ".svg", ".webp"
];

const sourceExtensions = [".js", ".jsx", ".ts", ".tsx"];

const ignored = new Set([
  "node_modules",
  "dist",
  ".git",
  ".vercel"
]);

const allFiles = [];
const sourceFiles = [];

function scan(dir) {
  if (!fs.existsSync(dir)) return;

  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.isDirectory() && ignored.has(item.name)) continue;

    const fullPath = path.join(dir, item.name);

    if (item.isDirectory()) {
      scan(fullPath);
    } else {
      allFiles.push(fullPath);

      if (sourceExtensions.includes(path.extname(item.name))) {
        sourceFiles.push(fullPath);
      }
    }
  }
}

// Scan project files
scan(SRC);

// Resolve an import to an existing file
function exists(importPath, importer) {
  const resolved = path.resolve(
    path.dirname(importer),
    importPath
  );

  const candidates = [
    resolved,
    ...extensions.map(ext => resolved + ext),
    ...extensions.map(ext =>
      path.join(resolved, "index" + ext)
    )
  ];

  return candidates.some(file => fs.existsSync(file));
}

// Find matching files by filename

function findMatches(importPath) {
  const basename = path.basename(importPath);
  const originalExt = path.extname(basename);

  // If an extension is specified, match it exactly.
  if (originalExt) {
    return allFiles.filter(file =>
      path.basename(file).toLowerCase() === basename.toLowerCase()
    );
  }

  const name = path.parse(basename).name.toLowerCase();

  // Prefer JavaScript/React source files for extensionless imports.
  const preferred = allFiles.filter(file =>
    sourceExtensions.includes(path.extname(file).toLowerCase()) &&
    path.parse(path.basename(file)).name.toLowerCase() === name
  );

  if (preferred.length > 0) return preferred;

  // Otherwise search other file types.
  return allFiles.filter(file =>
    path.parse(path.basename(file)).name.toLowerCase() === name
  );
}


// Generate a new relative import path
function getNewPath(importer, target, originalPath) {
  let relative = path.relative(
    path.dirname(importer),
    target
  ).split(path.sep).join("/");

  if (!relative.startsWith(".")) {
    relative = "./" + relative;
  }

  // Preserve extension style from the original import
  if (!path.extname(originalPath)) {
    relative = relative.replace(/\.(jsx?|tsx?|json)$/, "");
  }

  return relative;
}

let fixed = 0;
let missing = 0;
let ambiguous = 0;

for (const file of sourceFiles) {
  let content = fs.readFileSync(file, "utf8");
  const originalContent = content;

  const importRegex =
    /((?:import|export)\s+(?:[\s\S]*?\s+from\s+)?|import\s*\()(["'])(\.\.?\/[^"']+)\2/g;

  content = content.replace(
    importRegex,
    (full, prefix, quote, importPath) => {

      if (exists(importPath, file)) return full;

      const matches = findMatches(importPath);

      if (matches.length === 0) {
        missing++;
        console.log("\nNOT FOUND:", importPath);
        console.log("IN:", path.relative(ROOT, file));
        return full;
      }

      if (matches.length > 1) {
        ambiguous++;
        console.log("\nAMBIGUOUS:", importPath);
        console.log("IN:", path.relative(ROOT, file));

        matches.forEach(match =>
          console.log("  CANDIDATE:", path.relative(ROOT, match))
        );

        return full;
      }

      const newPath = getNewPath(file, matches[0], importPath);

      fixed++;

      console.log("\nFIX:", importPath);
      console.log("TO: ", newPath);
      console.log("IN: ", path.relative(ROOT, file));

      return prefix + quote + newPath + quote;
    }
  );

  if (WRITE && content !== originalContent) {
    fs.writeFileSync(file, content, "utf8");
  }
}

console.log("\n========== IMPORT REPAIR SUMMARY ==========");
console.log("Unique imports identified:", fixed);
console.log("Missing files:", missing);
console.log("Ambiguous imports:", ambiguous);

if (!WRITE) {
  console.log("\nDRY RUN: No files were modified.");
  console.log("Review the results, then run with --write.");
} else {
  console.log("\nImport updates have been applied.");
}
