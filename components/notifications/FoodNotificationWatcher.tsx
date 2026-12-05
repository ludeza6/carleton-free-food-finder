"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import type { FoodReport } from "@/types/report";

type EventItem = {
  id: number;
  title: string;
  building: string;
};

const POLL_INTERVAL = 60_000;

function getStoredIds(key: string): number[] {
  try {
    const value = localStorage.getItem(key);

    if (!value) {
      return [];
    }

    const parsed = JSON.parse(value);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function FoodNotificationWatcher() {
  const initialized = useRef(false);
  const previousReports = useRef<string | null>(null);
  const checking = useRef(false);
  const router = useRouter();

  const checkForFood = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    try {
      const [eventsResult, reportsResult] =
        await Promise.allSettled([
          fetch("/api/events", {
            cache: "no-store",
          }),
          fetch("/api/reports", {
            cache: "no-store",
          }),
        ]);

      const reports = reportsResult.status === "fulfilled" && reportsResult.value.ok
        ? (await reportsResult.value.json()) as FoodReport[] : null;
      const reportSnapshot = reports === null ? null : JSON.stringify(
        reports.map((report) => [
          report.id, report.status, report.expires_at, report.still_here_count,
          report.gone_count, report.last_confirmed_at,
        ]).sort((a, b) => Number(a[0]) - Number(b[0])),
      );
      const reportsChanged = reportSnapshot !== null && previousReports.current !== reportSnapshot;
      if (reportSnapshot !== null) previousReports.current = reportSnapshot;
      if (reportsChanged) router.refresh();
      if (eventsResult.status !== "fulfilled" || !eventsResult.value.ok || reports === null) return;

      const events = (await eventsResult.value.json()) as EventItem[];

      const currentEventIds = events.map(
        (event) => event.id,
      );

      const currentReportIds = reports.map(
        (report) => report.id,
      );

      const storedEventIds = getStoredIds(
        "cf3-known-event-ids",
      );

      const storedReportIds = getStoredIds(
        "cf3-known-report-ids",
      );

      if (!initialized.current) {
        const hasStoredState =
          localStorage.getItem(
            "cf3-notifications-initialized",
          ) === "true";

        if (!hasStoredState) {
          localStorage.setItem(
            "cf3-known-event-ids",
            JSON.stringify(currentEventIds),
          );

          localStorage.setItem(
            "cf3-known-report-ids",
            JSON.stringify(currentReportIds),
          );

          localStorage.setItem(
            "cf3-notifications-initialized",
            "true",
          );

          initialized.current = true;
          return;
        }

        initialized.current = true;
      }

      const newEvents = events.filter(
        (event) =>
          !storedEventIds.includes(event.id),
      );

      const newReports = reports.filter(
        (report) =>
          !storedReportIds.includes(report.id),
      );

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        for (const event of newEvents) {
          new Notification(
            `Free food: ${event.title}`,
            {
              body: `Reported at ${event.building}`,
            },
          );
        }

        for (const report of newReports) {
          new Notification(
            `Community food report: ${report.food_type}`,
            {
              body: `Food reported at ${report.building}`,
            },
          );
        }

      }

      if (newEvents.length > 0 && !reportsChanged) {
        router.refresh();
      }

      localStorage.setItem(
        "cf3-known-event-ids",
        JSON.stringify(currentEventIds),
      );

      localStorage.setItem(
        "cf3-known-report-ids",
        JSON.stringify(currentReportIds),
      );
    } catch (error) {
      console.error(
        "Failed to check for food notifications",
        error,
      );
    } finally {
      checking.current = false;
    }
  }, [router]);

  useEffect(() => {
    checkForFood();

    const interval = window.setInterval(
      checkForFood,
      POLL_INTERVAL,
    );

    return () => {
      window.clearInterval(interval);
    };
  }, [checkForFood]);

  return null;
}
