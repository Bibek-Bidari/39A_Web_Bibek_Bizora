import { api } from "./client";

export function getTeamMembers() {
  return api("/team");
}

export function createTeamMember(data) {
  return api("/team", { method: "POST", body: data });
}

export function updateTeamMember(id, data) {
  return api(`/team/${id}`, { method: "PUT", body: data });
}

export function updateTeamMemberRole(id, role) {
  return api(`/team/${id}/role`, { method: "PATCH", body: { role } });
}

export function updateTeamMemberStatus(id, isActive) {
  return api(`/team/${id}/status`, { method: "PATCH", body: { isActive } });
}

export function deleteTeamMember(id) {
  return api(`/team/${id}`, { method: "DELETE" });
}
