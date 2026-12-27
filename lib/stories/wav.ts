/** Joins WAV files that share one format into a single file with a correct length. */
export function joinWav(parts: Buffer[]) {
  const dataAt = (b: Buffer) => {
    for (let i = 12; i + 8 <= b.length; i += 8 + b.readUInt32LE(i + 4)) if (b.toString("ascii", i, i + 4) === "data") return i;
    throw new Error("not a WAV file");
  };
  const at = dataAt(parts[0]);
  const data = Buffer.concat(parts.map((p) => { const i = dataAt(p); return p.subarray(i + 8, i + 8 + p.readUInt32LE(i + 4)); }));
  const out = Buffer.concat([parts[0].subarray(0, at + 8), data]);
  out.writeUInt32LE(out.length - 8, 4);
  out.writeUInt32LE(data.length, at + 4);
  return out;
}
