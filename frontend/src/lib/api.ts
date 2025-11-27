export const API_URL = (import.meta as any).env?.VITE_API_URL || "http://localhost:4000/api";

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("token");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Erro ${res.status}: ${text}`);
  }

  return res.json();
}

export function storeAuthData(token: string, user: any, userType: "admin" | "customer") {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("userType", userType);
}

export function getAuthData() {
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");
  const userType = localStorage.getItem("userType") as "admin" | "customer" | null;

  return {
    token,
    user: user ? JSON.parse(user) : null,
    userType
  };
}

export function clearAuthData() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("userType");
}
