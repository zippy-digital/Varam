import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDirectory = path.dirname(fileURLToPath(new URL("../server.js", import.meta.url)));

export const uploadRoot = path.join(serverDirectory, "uploads");
export const aboutImageDirectory = path.join(uploadRoot, "about");
export const brandImageDirectory = path.join(uploadRoot, "brand");
export const serviceImageDirectory = path.join(uploadRoot, "services");
export const pageImageDirectory = path.join(uploadRoot, "pages");
