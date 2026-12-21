import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "../config/config.js";

export const UPLOAD_FOLDERS = ["avatars", "products", "documents"];

export function ensureUploadDirectories() {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
  for (const folder of UPLOAD_FOLDERS) {
    const dir = path.join(UPLOAD_ROOT, folder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function uploadPath(relativePath) {
  return path.join(UPLOAD_ROOT, relativePath);
}

export function buildUploadUrl(folder, filename) {
  if (!filename) return null;
  return `${folder}/${filename}`;
}

export async function removeUpload(relativePath) {
  if (!relativePath || typeof relativePath !== "string") return;
  const clean = relativePath.replace(/^\/?uploads\//, "");
  const fullPath = path.resolve(UPLOAD_ROOT, clean);
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep)) return;
  await fsp.unlink(fullPath).catch(() => {});
}

export function removeMulterFile(file) {
  if (!file?.path) return;
  fsp.unlink(file.path).catch(() => {});
}
