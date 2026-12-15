import { api } from "./client";

export function getTeamMembers() {
  return api("/team");
}

export function createTeamMember(data) {
  return api("/team", { method: "POST", body: data });
}

export function updateTeamMemberRole(id, role) {
  return api(`/team/${id}/role`, { method: "PATCH", body: { role } });
}
