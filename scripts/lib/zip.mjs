/**
 * A ZIP writer, because none of the obvious tools on Windows could make one
 * this project can use (D-085).
 *
 *  - PowerShell's `Compress-Archive` throws opening Next's navigation payload
 *    files, which are named things like `__next.!KHNpdGUp/blog/$d$slug/…`.
 *  - `tar -a -cf x.zip` looks like it works and silently writes a **tar**. The
 *    first version of the build script shipped one, Netlify rejected it with
 *    "this doesn't appear to be a valid zip archive", and nothing had checked.
 *  - The bundled `tar` here is GNU tar, which cannot write zip at all.
 *
 * So: deflate from `node:zlib` and the archive format written out by hand. No
 * dependency, no platform branch, and `verifyZip` below means the failure that
 * started this cannot repeat silently.
 *
 * Deliberately not implemented: zip64 (needed past 4 GB), encryption, and
 * directory entries, which readers infer from the paths.
 */
import { deflateRawSync } from "node:zlib";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** MS-DOS packed time and date, which is what the format stores. */
function dosStamp(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time: time & 0xffff, date: day & 0xffff };
}

function walk(dir, base = dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, base, found);
    else if (entry.isFile()) found.push(relative(base, path));
  }
  return found;
}

/**
 * Zip every file under `dir` into `target`. Returns the number of entries.
 * Paths are stored with forward slashes, which the format requires.
 */
export function zipDirectory(dir, target) {
  const files = walk(dir).sort();
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const file of files) {
    const name = Buffer.from(file.split(sep).join("/"), "utf8");
    const contents = readFileSync(join(dir, file));
    const deflated = deflateRawSync(contents, { level: 9 });
    const { time, date } = dosStamp(statSync(join(dir, file)).mtime);
    const crc = crc32(contents);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(contents.length, 22);
    local.writeUInt16LE(name.length, 26);
    chunks.push(local, name, deflated);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4); // version made by
    entry.writeUInt16LE(20, 6); // version needed
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(time, 12);
    entry.writeUInt16LE(date, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(deflated.length, 20);
    entry.writeUInt32LE(contents.length, 24);
    entry.writeUInt16LE(name.length, 28);
    // External attributes: a regular file, 0644. `>>> 0` because `<<` is a
    // signed 32-bit operation in JS and this value overflows into negative.
    entry.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, name);

    offset += local.length + name.length + deflated.length;
  }

  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  writeFileSync(target, Buffer.concat([...chunks, directory, end]));
  return files.length;
}

/**
 * Read the archive back and check it is what it claims to be. The whole reason
 * this exists is that a tar named `.zip` looked fine until Netlify opened it.
 */
export function verifyZip(target, expectedEntries) {
  const buffer = readFileSync(target);

  if (buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error(`${target} does not start with a local file header — it is not a zip archive.`);
  }

  // The end-of-central-directory record is the last 22 bytes when there is no
  // archive comment, which is the only kind this writer produces.
  const end = buffer.length - 22;
  if (buffer.readUInt32LE(end) !== 0x06054b50) {
    throw new Error(`${target} has no end-of-central-directory record.`);
  }

  const entries = buffer.readUInt16LE(end + 10);
  if (entries !== expectedEntries) {
    throw new Error(`${target} lists ${entries} entries, expected ${expectedEntries}.`);
  }

  return entries;
}
