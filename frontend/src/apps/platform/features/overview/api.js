import client from "@/core/api/client.js";

export async function fetchOverview() {
  const { data } = await client.get("/platform/overview");
  return data?.data ?? data;
}

export async function fetchAnalytics(jours = 30) {
  const { data } = await client.get("/platform/analytics", {
    params: { jours },
  });
  return data?.data ?? data;
}
