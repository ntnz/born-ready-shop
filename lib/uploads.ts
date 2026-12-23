import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data/uploads";

const OK_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

// saves an uploaded image, returns the filename (or null if it wasn't an image)
export async function saveImage(file: File) {
  const ext = OK_TYPES[file.type];
  if (!ext || file.size === 0) return null;
  if (file.size > 5 * 1024 * 1024) return null; // 5mb is plenty

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = crypto.randomBytes(8).toString("hex") + ext;
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function deleteImage(name: string) {
  await fs.unlink(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(name))).catch(() => {});
}
