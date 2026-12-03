import api from "../services/api";

export default function pageImageUrl(image) {
  if (!image) return "";
  if (image.startsWith("/uploads/")) {
    return new URL(image, api.defaults.baseURL || window.location.origin).href;
  }
  return image;
}
