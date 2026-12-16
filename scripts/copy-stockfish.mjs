import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const stockfishRoot = path.join(projectRoot, "node_modules", "stockfish");
const destDir = path.join(projectRoot, "public", "stockfish");

function findSourceDir() {
  const candidates = [
    path.join(stockfishRoot, "bin"),
    path.join(stockfishRoot, "src"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

function copyIfChanged(srcPath, destPath) {
  const srcStat = fs.statSync(srcPath);
  if (fs.existsSync(destPath)) {
    const destStat = fs.statSync(destPath);
    if (destStat.size === srcStat.size) return false;
  }
  fs.copyFileSync(srcPath, destPath);
  return true;
}

function main() {
  const srcDir = findSourceDir();
  if (!srcDir) {
    throw new Error(
      `Stockfish binaries not found under ${stockfishRoot}. Run npm install.`
    );
  }

  const entries = fs.readdirSync(srcDir);
  const jsName = entries.find(
    (name) => name.includes("lite-single") && name.endsWith(".js")
  );
  if (!jsName) {
    throw new Error(`Could not find *-lite-single.js in ${srcDir}`);
  }

  const expectedWasmName = jsName.replace(/\.js$/i, ".wasm");
  const wasmName = entries.includes(expectedWasmName)
    ? expectedWasmName
    : entries.find(
        (name) => name.includes("lite-single") && name.endsWith(".wasm")
      );
  if (!wasmName) {
    throw new Error(`Could not find *-lite-single.wasm in ${srcDir}`);
  }

  fs.mkdirSync(destDir, { recursive: true });
  const copiedJs = copyIfChanged(
    path.join(srcDir, jsName),
    path.join(destDir, "stockfish.js")
  );
  const copiedWasm = copyIfChanged(
    path.join(srcDir, wasmName),
    path.join(destDir, "stockfish.wasm")
  );

  if (copiedJs || copiedWasm) {
    console.log(
      `[copy-stockfish] Copied ${jsName} + ${wasmName} -> public/stockfish/`
    );
  }
}

main();
