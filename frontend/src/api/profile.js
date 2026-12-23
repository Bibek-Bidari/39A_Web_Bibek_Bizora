import { api } from "./client";

export function getMyProfile() {
  return api("/profile");
}

export function updateMyProfile(data) {
  return api("/profile", { method: "PUT", body: data });
}

export function uploadAvatar(formData) {
  return api("/profile/avatar", { method: "PUT", body: formData });
}

export function removeAvatar() {
  return api("/profile/avatar", { method: "DELETE" });
}

export function changeMyPassword(data) {
  return api("/profile/password", { method: "PATCH", body: data });
}
