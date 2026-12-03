import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";

const imageTypes = {
  "image/jpeg": { extensions: [".jpg", ".jpeg"], extension: ".jpg" },
  "image/png": { extensions: [".png"], extension: ".png" },
  "image/webp": { extensions: [".webp"], extension: ".webp" },
  "image/avif": { extensions: [".avif"], extension: ".avif" },
};

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const type = imageTypes[file.mimetype];
    if (!type || !type.extensions.includes(path.extname(file.originalname).toLowerCase())) {
      const error = new Error("Upload a JPG, PNG, WebP or AVIF image.");
      error.status = 400;
      return callback(error);
    }
    callback(null, true);
  },
});

export function handleImageUpload(req, res, next) {
  imageUpload.single("image")(req, res, error => {
    if (!error) return next();
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? "Images must be 5 MB or smaller." : error.message,
    });
  });
}

function matchesImageSignature(file) {
  const { buffer, mimetype } = file;
  if (mimetype === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimetype === "image/webp") return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  if (mimetype === "image/avif") return buffer.toString("ascii", 4, 8) === "ftyp" && ["avif", "avis"].includes(buffer.toString("ascii", 8, 12));
  return false;
}

export async function saveUploadedImage(file, directory) {
  if (!file || !matchesImageSignature(file)) {
    const error = new Error("The uploaded file is not a valid supported image.");
    error.status = 400;
    throw error;
  }
  const extension = imageTypes[file.mimetype].extension;
  const filename = `${randomUUID()}${extension}`;
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), file.buffer, { flag: "wx" });
  return filename;
}
