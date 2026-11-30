import { apiRequest } from "./api";

export async function login(email: string, password: string) {
  const { data } = await apiRequest("POST /api/auth/login", { email, password });
  return data;
}

/** El refresco viaja en cookie HttpOnly; el cuerpo queda vacío. */
export async function refreshSession() {
  const { data } = await apiRequest("POST /api/auth/refresh", {});
  return data;
}

export async function logout() {
  await apiRequest("POST /api/auth/logout", {});
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await apiRequest("PUT /api/auth/password", { currentPassword, newPassword });
}
