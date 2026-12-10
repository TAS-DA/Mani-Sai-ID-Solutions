import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const dir = "public";
const norm = (s) => s.toLowerCase().replace(/[_,]+/g, " ").replace(/\s+/g, " ");
const map = [
  ["custom identity", "hero-1-custom-identity"],
  ["precision machinery", "hero-2-precision-machinery"],
  ["quality begins", "hero-3-quality-materials"],
  ["built for bulk", "hero-4-built-for-bulk"],
];
fs.mkdirSync("design-source", { recursive: true });
for (const [key, out] of map) {
  const f = fs.readdirSync(dir).find((n) => norm(n).startsWith(key) && n.toLowerCase().endsWith(".png"));
  if (!f) throw new Error("Missing image for: " + key);
  const outPath = path.join(dir, out + ".webp");
  const info = await sharp(path.join(dir, f)).webp({ quality: 82 }).toFile(outPath);
  fs.renameSync(path.join(dir, f), path.join("design-source", f)); // keep originals OUT of public
  console.log("ok", f, "->", out + ".webp", `${(info.size / 1024).toFixed(1)} KB`, `${info.width}x${info.height}`);
}
