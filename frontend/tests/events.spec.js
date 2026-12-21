import { test, expect } from "@playwright/test";
import {
  calendarUrl,
  dateLabel,
  sortEvents,
  timeLabel,
} from "../src/lib/events.js";

const at = (value) => Date.parse(value);
const titles = (list) => list.map(({ title }) => title);

test("events move from upcoming to past in Jaipur time", () => {
  const events = [
    { title: "Later", starts_at: "2027-03-01" },
    { title: "Timed", starts_at: "2027-01-10T14:00+05:30" },
    {
      title: "Ended",
      starts_at: "2027-01-10T09:00+05:30",
      ends_at: "2027-01-10T10:00+05:30",
    },
    { title: "Old", starts_at: "2026-01-01" },
    { title: "Undated" },
  ];
  const noon = sortEvents(events, at("2027-01-10T12:00+05:30"));
  expect(titles(noon.upcoming)).toEqual(["Timed", "Later"]);
  expect(titles(noon.past)).toEqual(["Ended", "Old"]);
  expect(titles(noon.undated)).toEqual(["Undated"]);

  // Without an end time, an event lasts until midnight in Jaipur.
  const last = sortEvents(events, at("2027-01-10T23:59+05:30"));
  expect(titles(last.upcoming)).toContain("Timed");
  const next = sortEvents(events, at("2027-01-11T00:00+05:30"));
  expect(titles(next.past)).toEqual(["Timed", "Ended", "Old"]);
});

test("event labels and calendar links", () => {
  const talk = {
    title: "Talk & tea",
    starts_at: "2027-01-10T14:00+05:30",
    ends_at: "2027-01-10T15:30+05:30",
  };
  expect(dateLabel(talk)).toBe("10 January 2027");
  expect(timeLabel(talk)).toBe("2:00 pm – 3:30 pm IST");
  const url = new URL(calendarUrl(talk));
  expect(url.searchParams.get("text")).toBe("Talk & tea");
  expect(url.searchParams.get("dates")).toBe(
    "20270110T083000Z/20270110T100000Z",
  );

  const camp = {
    title: "Camp",
    starts_at: "2027-01-10",
    ends_at: "2027-01-11",
  };
  expect(dateLabel(camp)).toBe("10 January 2027 – 11 January 2027");
  expect(timeLabel(camp)).toBe("");
  // Google treats the end of an all-day event as exclusive.
  expect(new URL(calendarUrl(camp)).searchParams.get("dates")).toBe(
    "20270110/20270112",
  );
});
