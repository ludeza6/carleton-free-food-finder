import type { FoodReport } from "../../types/report";

export function isActiveReport(report: Pick<FoodReport, "status" | "expires_at">, now: number) {
  return report.status === "active" && Date.parse(report.expires_at) > now;
}
