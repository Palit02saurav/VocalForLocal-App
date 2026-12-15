import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const API_BASE = process.env.EXPO_PUBLIC_API_URL;
export const TOKEN_KEY = "customer_token";

const client = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { "x-client": "app" },
});

client.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function request(method, path, body) {
  try {
    const res = await client.request({ url: path, method, data: body });
    return { data: res.data, status: res.status };
  } catch (err) {
    console.log(
      "API ERROR",
      method,
      `${API_BASE}${path}`,
      err.code,
      err.message,
    );
    const status = err.response?.status;
    const data = err.response?.data ?? null;
    const wrapped = new Error(
      data?.message || `Request failed with status ${status}`,
    );
    wrapped.status = status;
    wrapped.data = data;
    throw wrapped;
  }
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  patch: (path, body) => request("PATCH", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path) => request("DELETE", path),
};

export { client };
export default api;
