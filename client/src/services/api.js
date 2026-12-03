import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5001/api" : "/api");

const api = axios.create({
  baseURL: new URL(apiUrl, window.location.origin).href,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("varam_admin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
