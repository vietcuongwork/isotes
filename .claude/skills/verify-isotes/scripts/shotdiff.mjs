#!/usr/bin/env node
// Compares two folders of same-named PNG screenshots pixel by pixel, below the status bar.
// Usage: node .claude/skills/verify-isotes/scripts/shotdiff.mjs <baseline-dir> <new-dir>
// No install: `sips -s format bmp` (ships with macOS) converts each PNG to a 24-bit BMP.
// Prints, per file, the count of differing pixels and their bounding box. A box no bigger
// than the text caret (blinks) counts as clean. Exit 1 if any file is not clean.
// SHOTDIFF_IGNORE=x0,y0,x1,y1 skips one box, in px at 3x (for example a trip title behind the scrim).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCALE = 3;
const STATUS_BAR_PT = 62;
const CARET_MAX_W = 15; // px at 3x (a caret is about 2 pt wide)
const CARET_MAX_H = 90; // px at 3x (a caret is about 25 pt tall)

const [baseDir, newDir] = process.argv.slice(2);
if (!baseDir || !newDir) {
  console.error("usage: shotdiff.mjs <baseline-dir> <new-dir>");
  process.exit(2);
}
const ignoreBox = process.env.SHOTDIFF_IGNORE?.split(",").map(Number);
const ignored = (x, y) =>
  ignoreBox !== undefined &&
  x >= ignoreBox[0] &&
  y >= ignoreBox[1] &&
  x <= ignoreBox[2] &&
  y <= ignoreBox[3];

const work = mkdtempSync(join(process.env.SHOTDIFF_TMP ?? tmpdir(), "shotdiff-"));

function toBmp(png, name) {
  const out = join(work, name);
  execFileSync("sips", ["-s", "format", "bmp", png, "--out", out], { stdio: "ignore" });
  const buf = readFileSync(out);
  const offset = buf.readUInt32LE(10);
  const width = buf.readInt32LE(18);
  const rawHeight = buf.readInt32LE(22);
  const bpp = buf.readUInt16LE(28);
  if (bpp !== 24 && bpp !== 32) throw new Error(`${png}: unsupported ${bpp} bpp`);
  const height = Math.abs(rawHeight);
  const bytes = bpp / 8;
  const stride = Math.ceil((width * bytes) / 4) * 4;
  const topDown = rawHeight < 0;
  // Returns the byte offset of the row that is y rows from the top of the picture.
  const rowStart = (y) => offset + (topDown ? y : height - 1 - y) * stride;
  return { buf, width, height, bytes, rowStart };
}

const files = readdirSync(baseDir).filter((f) => f.endsWith(".png")).sort();
let notClean = 0;

for (const file of files) {
  let line;
  try {
    const a = toBmp(join(baseDir, file), `a-${file}.bmp`);
    const b = toBmp(join(newDir, file), `b-${file}.bmp`);
    if (a.width !== b.width || a.height !== b.height) {
      line = `${file}: size differs (${a.width}x${a.height} vs ${b.width}x${b.height})`;
      notClean++;
    } else {
      const yStart = STATUS_BAR_PT * SCALE;
      let count = 0;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -1;
      let maxY = -1;
      for (let y = yStart; y < a.height; y++) {
        const ra = a.rowStart(y);
        const rb = b.rowStart(y);
        for (let x = 0; x < a.width; x++) {
          if (ignored(x, y)) continue;
          const i = x * a.bytes;
          if (
            a.buf[ra + i] !== b.buf[rb + i] ||
            a.buf[ra + i + 1] !== b.buf[rb + i + 1] ||
            a.buf[ra + i + 2] !== b.buf[rb + i + 2]
          ) {
            count++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (count === 0) {
        line = `${file}: 0 differing pixels`;
      } else {
        const w = maxX - minX + 1;
        const h = maxY - minY + 1;
        const caret = w <= CARET_MAX_W && h <= CARET_MAX_H;
        if (!caret) notClean++;
        line = `${file}: ${count} differing pixels, box x ${minX}-${maxX}, y ${minY}-${maxY} (${w}x${h} px)${caret ? ", caret-sized, clean" : ", NOT clean"}`;
      }
    }
  } catch (err) {
    line = `${file}: ${err.message}`;
    notClean++;
  }
  console.log(line);
}

rmSync(work, { recursive: true, force: true });
console.log(notClean === 0 ? `clean: ${files.length} of ${files.length}` : `NOT clean: ${notClean} of ${files.length}`);
process.exit(notClean === 0 ? 0 : 1);
