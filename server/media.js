import sharp from "sharp";
import { createHash } from "node:crypto";
// IDs are internal to SQLite. No download endpoint accepts a user-supplied ID.
export function mediaStore(db) {
  const add = db.prepare("INSERT OR IGNORE INTO media VALUES(?,?)");
  const get = db.prepare("SELECT body FROM media WHERE id=?");
  return {
    encode: (data) =>
      JSON.stringify(data, (_, v) => {
        if (typeof v !== "string" || !v.startsWith("data:image/")) return v;
        const id = createHash("sha256").update(v).digest("hex");
        add.run(id, v);
        return { $astralMedia: id };
      }),
    decode: (raw) =>
      JSON.parse(raw, (_, v) => {
        if (!v?.$astralMedia) return v;
        const row = get.get(v.$astralMedia);
        if (!row) throw Error("Arquivo da campanha ausente");
        return row.body;
      }),
  };
}
export async function validateUploads(q) {
  const images = new Set();
  JSON.stringify(q, (k, v) => {
    if (typeof v === "string" && v.startsWith("data:image/")) images.add(v);
    if (
      ["image", "photo", "art", "src", "source", "map"].includes(k) &&
      v &&
      typeof v === "string" &&
      !v.startsWith("data:image/")
    )
      throw Error("Use uma imagem importada");
    return v;
  });
  for (const data of images) {
    const type = data.match(
      /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/,
    )?.[1];
    if (!type || data.length > 250000)
      throw Error("Imagem inválida ou muito grande");
    const img = sharp(Buffer.from(data.split(",")[1], "base64"), {
      limitInputPixels: 4000000,
    });
    const info = await img.metadata();
    if (info.format !== type || info.exif || info.xmp)
      throw Error("Reimporte a imagem no editor");
    await img.raw().toBuffer();
  }
}
