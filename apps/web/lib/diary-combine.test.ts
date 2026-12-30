// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { emptyDiary, type Diary } from "@/lib/diary";
import { combineForMove, isDateList, mergeDiaries, parseImportedFile } from "@/lib/diary-io";
import { activePregnancy } from "@/lib/pregnancy/record";
import { endPregnancy, startPregnancy } from "@/lib/pregnancy/actions";

const start = (diary: Diary, firstDay: string) => startPregnancy(diary, { method: "lmp", lmp: firstDay, cycleLength: null }, "noNews");

describe("moving the device diary to an account that already holds one", () => {
  const host = start({ ...emptyDiary("en"), days: { "2026-05-02": { flow: "light", symptoms: {} } } }, "2026-06-01");
  const id = activePregnancy(host.pregnancies ?? [])!.id;

  it("does not restart a pregnancy that ended on the device", () => {
    const device = endPregnancy(host, id, "ended", "2026-08-10");
    const moved = combineForMove(host, device);
    expect(moved.pregnancies).toHaveLength(1);
    expect(moved.pregnancies![0].end).toEqual(device.pregnancies![0].end);
    expect(activePregnancy(moved.pregnancies ?? [])).toBeNull();
  });

  it("adds a pregnancy the device lacks, but never a second one going on", () => {
    expect(combineForMove(host, emptyDiary("en")).pregnancies?.map((item) => item.id)).toEqual([id]);
    const other = start(emptyDiary("en"), "2026-07-01");
    const moved = combineForMove(host, other);
    expect(moved.pregnancies?.map((item) => item.id)).toEqual(other.pregnancies!.map((item) => item.id));
  });

  it("keeps the days of both and the settings of the device", () => {
    const device: Diary = {
      ...emptyDiary("es"),
      forecastingEnabled: false,
      days: { "2026-05-02": { flow: "heavy", symptoms: {} }, "2026-05-03": { flow: "light", symptoms: {} } },
    };
    const moved = combineForMove(host, device);
    expect(moved.days["2026-05-02"].flow).toBe("heavy");
    expect(moved.days["2026-05-03"].flow).toBe("light");
    expect(moved.locale).toBe("es");
    expect(moved.forecastingEnabled).toBe(false);
  });
});

describe("importing a plain list of dates", () => {
  const mine: Diary = {
    ...emptyDiary("en"),
    days: { "2026-03-01": { flow: "heavy", symptoms: {} }, "2026-03-02": { symptoms: { cramps: "mild" } } },
    periodStarts: ["2026-03-01"],
  };

  it("is told apart from a full backup", () => {
    expect(isDateList("date\n2026-03-01\n")).toBe(true);
    expect(isDateList("\uFEFF2026-02-30\r\n2026-03-01")).toBe(true);
    expect(isDateList("date,flow\n2026-03-01,heavy")).toBe(false);
    expect(isDateList('{"schemaVersion":9}')).toBe(false);
    expect(isDateList("")).toBe(false);
  });

  it("keeps the flow written down and fills in only the days without one", () => {
    const list = "2026-03-01\n2026-03-02\n2026-03-29";
    const merged = mergeDiaries(mine, parseImportedFile(list), "en", { flowIsGuess: isDateList(list) });
    expect(merged.days["2026-03-01"].flow).toBe("heavy");
    expect(merged.days["2026-03-02"]).toMatchObject({ flow: "medium", symptoms: { cramps: "mild" } });
    expect(merged.days["2026-03-29"].flow).toBe("medium");
  });

  it("lets a full backup change the flow, as before", () => {
    const csv = "date,flow\n2026-03-01,light";
    const merged = mergeDiaries(mine, parseImportedFile(csv), "en", { flowIsGuess: isDateList(csv) });
    expect(merged.days["2026-03-01"].flow).toBe("light");
  });
});
