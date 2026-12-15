import * as SecureStore from "expo-secure-store";
import api, { TOKEN_KEY } from "./api";
import { showToast } from "./toast";
import { emitStorage } from "./events";

let currentUser = null;

const NETWORK_ERROR = "Could not reach the server. Is the backend running?";
const errorMessage = (err) => (err.status ? err.message : NETWORK_ERROR);

export const getCurrentUser = () => currentUser;
export const isLoggedIn = () => !!currentUser;

// Used by the profile screen after the user edits their details
export const setCurrentUser = (user) => {
  currentUser = user;
  emitStorage();
};

const startSession = async (body, greeting) => {
  currentUser = body.data?.user || null;
  if (body.data?.token) {
    await SecureStore.setItemAsync(TOKEN_KEY, body.data.token);
  }
  emitStorage();
  showToast(`${greeting}, ${currentUser?.name || ""}!`);
};

export const signUp = async ({ name, email, phone, password }) => {
  try {
    const res = await api.post("/customer/auth/signup", {
      name,
      email,
      phone,
      password,
    });
    return { success: true, message: res.data.message };
  } catch (err) {
    return { success: false, message: errorMessage(err) };
  }
};

export const verifyOtp = async (email, otp) => {
  try {
    const res = await api.post("/customer/auth/verify-otp", { email, otp });
    await startSession(res.data, "Welcome");
    return { success: true };
  } catch (err) {
    return { success: false, message: errorMessage(err) };
  }
};

export const skipOtp = async (email) => {
  try {
    const res = await api.post("/customer/auth/skip-otp", { email });
    await startSession(res.data, "Welcome");
    return { success: true };
  } catch (err) {
    return { success: false, message: errorMessage(err) };
  }
};

export const resendOtp = async (email) => {
  try {
    const res = await api.post("/customer/auth/resend-otp", { email });
    return { success: true, message: res.data.message };
  } catch (err) {
    return { success: false, message: errorMessage(err) };
  }
};

export const signIn = async ({ email, password }) => {
  try {
    const res = await api.post("/customer/auth/login", { email, password });
    await startSession(res.data, "Welcome back");
    return { success: true };
  } catch (err) {
    return { success: false, message: errorMessage(err) };
  }
};

export const signOut = async () => {
  try {
    await api.post("/customer/auth/logout");
  } catch {}
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  currentUser = null;
  emitStorage();
};

// Run once when the app opens: restores the logged-in user from the saved token
export const checkAuth = async () => {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return null;
    const res = await api.get("/customer/auth/me");
    currentUser = res.data?.data?.user || null;
    emitStorage();
    return currentUser;
  } catch (err) {
    if (err.status === 401) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      currentUser = null;
      emitStorage();
    }
    return null;
  }
};
