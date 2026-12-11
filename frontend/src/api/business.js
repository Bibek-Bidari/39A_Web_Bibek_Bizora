import { api } from "./client";

export function getBusinessOverview() {
  return api("/business/overview");
}
