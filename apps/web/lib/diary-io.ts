// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import {
  DIARY_SCHEMA_VERSION,
  NewerDiaryError,
  emptyDiary,
  emptyDayLog,
  isEmptyDayLog,
  isIsoDate,
  parseDiary,
  sanitizeDayLog,
  type DayLog,
  type Diary,
  type CustomSymptomId,
  type SymptomId,
  type SymptomMap,
  type SymptomValue,
} from "@/lib/diary";
import type { Locale } from "@/lib/i18n";
import type { PregnancyRecord } from "@/lib/pregnancy/record";

// YYYY-MM-DD as text. isIsoDate also checks that the day exists.
const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

export type ImportPreview = {
  days: number;
  starts: number;
  /** Pregnancies in the file that this diary does not hold (by id). Only a JSON file brings any. */
  pregnancies: number;
};

function csvEscape(value: string): string {
  // Any line break, \r alone included, must be quoted: the reader ends a record on either.
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
}

export function serializeSymptoms(symptoms: SymptomMap): string {
  return Object.entries(symptoms)
    .filter((entry): entry is [SymptomId, SymptomValue] => Boolean(entry[1]))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, value]) => `${id}:${value}`)
    .join(";");
}

export function parseSymptomsCell(
  raw: string,
  allowedCustomIds: ReadonlySet<CustomSymptomId> = new Set(),
): SymptomMap {
  const symptoms: SymptomMap = {};
  if (!raw.trim()) return symptoms;
  for (const part of raw.split(";")) {
    const [id, value] = part.split(":").map((item) => item.trim());
    const log = sanitizeDayLog(
      { symptoms: { [id]: value ?? "present" } },
      allowedCustomIds,
    );
    Object.assign(symptoms, log.symptoms);
  }
  return symptoms;
}

export function diaryToJson(diary: Diary): string {
  return JSON.stringify(diary, null, 2);
}

export function diaryToCsv(diary: Diary): string {
  // schemaVersion (first row only, like customSymptoms) lets a later build's
  // file be refused by an older build instead of imported with values dropped.
  // bbtCelsius: the day's temperature in degrees Celsius with a dot, whatever
  // unit the screen shows.
  const header =
    "date,flow,cervicalMucus,symptoms,cramps,headache,note,periodStart,customSymptoms,favoriteSymptomIds,bbtCelsius,schemaVersion";
  const dates = new Set([...Object.keys(diary.days), ...diary.periodStarts]);
  const sortedDates = [...dates].sort();
  const rows = sortedDates.map((date, index) => {
    const log = diary.days[date] ?? emptyDayLog();
    const start = diary.periodStarts.includes(date) ? "1" : "";
    return [
      date,
      log.flow ?? "",
      log.cervicalMucus ?? "",
      serializeSymptoms(log.symptoms),
      log.symptoms.cramps ?? "",
      log.symptoms.headache ?? "",
      log.note ?? "",
      start,
      index === 0 ? JSON.stringify(diary.customSymptoms) : "",
      index === 0 ? diary.favoriteSymptomIds.join(";") : "",
      log.bbt === undefined ? "" : String(log.bbt),
      index === 0 ? String(DIARY_SCHEMA_VERSION) : "",
    ]
      .map((cell) => csvEscape(String(cell)))
      .join(",");
  });
  if (rows.length === 0) {
    rows.push(
      [
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        JSON.stringify(diary.customSymptoms),
        diary.favoriteSymptomIds.join(";"),
        "",
        String(DIARY_SCHEMA_VERSION),
      ]
        .map((cell) => csvEscape(String(cell)))
        .join(","),
    );
  }
  return `${header}\n${rows.join("\n")}\n`;
}

// Both readers follow RFC 4180: a quote opens a quoted cell only at the start of
// a cell (after spaces at most); inside one, "" is a quote and a single quote
// closes it. A quote in the middle of an unquoted cell (5" tall, from another
// app) is just a character, so it cannot swallow the rest of the file.

// Splits a CSV text into records. A quoted cell may hold a line break (a note
// written on two lines), so only a line break outside quotes ends a record.
function splitCsvRecords(text: string): string[] {
  const records: string[] = [];
  let current = "";
  let quoted = false;
  let cellStart = true;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      current += char;
      if (char === '"') {
        if (text[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          quoted = false;
        }
      }
      continue;
    }
    if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      records.push(current);
      current = "";
      cellStart = true;
      continue;
    }
    current += char;
    if (char === '"' && cellStart) quoted = true;
    if (char === ",") cellStart = true;
    else if (char !== " " && char !== "\t") cellStart = false;
  }
  records.push(current);
  return records;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"' && current.trim() === "") {
      quoted = true;
      current = "";
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

/**
 * A plain list of dates, with or without its "date" title. Sniffs the shape, not
 * the date: a headerless list whose first line is an impossible day (2026-02-30)
 * is still a list; that row is skipped when it is read.
 */
function isDateListHeader(header: string[]): boolean {
  return header.length === 1 && (header[0] === "date" || DATE_SHAPE.test(header[0]));
}

/** Whether an import file only lists dates: the flow it then brings is a guess, never worth more than one written down. */
export function isDateList(raw: string): boolean {
  const first = splitCsvRecords(raw.trim()).map((line) => line.trim()).find(Boolean);
  return first !== undefined && isDateListHeader(splitCsvLine(first).map((cell) => cell.trim().toLowerCase()));
}

function parseCsvDiary(text: string): Diary {
  const lines = splitCsvRecords(text).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Invalid diary");
  const header = splitCsvLine(lines[0]).map((cell) => cell.trim().toLowerCase());
  const versionColumn = header.indexOf("schemaversion");
  if (versionColumn >= 0) {
    for (const line of lines.slice(1)) {
      const version = Number((splitCsvLine(line)[versionColumn] ?? "").trim());
      if (Number.isFinite(version) && version > DIARY_SCHEMA_VERSION) throw new NewerDiaryError(version);
    }
  }
  const days: Record<string, DayLog> = {};
  const starts: string[] = [];

  if (isDateListHeader(header)) {
    const dates = header[0] === "date" ? lines.slice(1) : lines;
    for (const raw of dates) {
      const iso = splitCsvLine(raw)[0]?.trim() ?? "";
      if (!isIsoDate(iso)) continue;
      days[iso] = { flow: "medium", symptoms: {} };
      starts.push(iso);
    }
    return parseDiary({
      schemaVersion: 3,
      periodStarts: starts,
      days,
      locale: "es",
      poolOptIn: false,
      poolContributorKey: null,
      poolLastSyncedAt: null,
      recoveryEmailSet: false,
    });
  }

  const index = Object.fromEntries(header.map((name, i) => [name, i]));
  const metadataRows = lines.slice(1).map((line) => splitCsvLine(line));
  const customSymptoms = metadataRows.flatMap((cells) => {
    const raw = index.customsymptoms === undefined ? "" : (cells[index.customsymptoms] ?? "").trim();
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const customDiary = parseDiary({
    schemaVersion: 4,
    periodStarts: [],
    days: {},
    locale: "es",
    customSymptoms,
    favoriteSymptomIds: [],
  });
  const allowedCustomIds = new Set(customDiary.customSymptoms.map((item) => item.id));
  const favoriteSymptomIds = metadataRows.flatMap((cells) => {
    const raw =
      index.favoritesymptomids === undefined
        ? ""
        : (cells[index.favoritesymptomids] ?? "").trim();
    return raw ? raw.split(";").map((item) => item.trim()).filter(Boolean) : [];
  });
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const iso = (cells[index.date] ?? "").trim();
    if (!isIsoDate(iso)) continue;
    const fromCell =
      index.symptoms !== undefined
        ? parseSymptomsCell(cells[index.symptoms] ?? "", allowedCustomIds)
        : {};
    const bbtCell = index.bbtcelsius === undefined ? "" : (cells[index.bbtcelsius] ?? "").trim();
    const log = sanitizeDayLog({
      flow: cells[index.flow] || cells[index.bleeding] || undefined,
      cervicalMucus: cells[index.cervicalmucus] || cells[index.cervical_mucus] || cells[index.mucus] || undefined,
      symptoms: fromCell,
      cramps: cells[index.cramps] || undefined,
      headache: cells[index.headache] || undefined,
      note: index.note === undefined ? undefined : cells[index.note],
      // A number with a dot; anything else (a comma, text, out of range) is dropped by the sanitizer.
      bbt: bbtCell ? Number(bbtCell) : undefined,
    }, allowedCustomIds);
    if (!isEmptyDayLog(log)) days[iso] = log;
    const startFlag = (cells[index.periodstart] ?? cells[index.period_start] ?? "").trim();
    if (startFlag === "1" || startFlag.toLowerCase() === "true") starts.push(iso);
  }
  return parseDiary({
    schemaVersion: 3,
    periodStarts: starts,
    days,
    locale: "es",
    poolOptIn: false,
    poolContributorKey: null,
    poolLastSyncedAt: null,
    recoveryEmailSet: false,
    customSymptoms: customDiary.customSymptoms,
    ...(index.favoritesymptomids === undefined ? {} : { favoriteSymptomIds }),
  });
}

export function parseImportedFile(text: string): Diary {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Invalid diary");
  if (trimmed.startsWith("{")) return parseDiary(trimmed);
  return parseCsvDiary(trimmed);
}

/** The pregnancies of `incoming` that `current` does not hold, by id. */
function newPregnancies(current: Diary, incoming: Diary): PregnancyRecord[] {
  const mine = current.pregnancies ?? [];
  return (incoming.pregnancies ?? []).filter((item) => !mine.some((record) => record.id === item.id));
}

export function previewImport(incoming: Diary, current?: Diary): ImportPreview {
  return {
    days: Object.keys(incoming.days).length,
    starts: incoming.periodStarts.length,
    pregnancies: current ? newPregnancies(current, incoming).length : (incoming.pregnancies ?? []).length,
  };
}

/**
 * Whether an import adds the file's pregnancies unless she says otherwise: only
 * into a diary with nothing in it (a backup restored). Anywhere else she ticks
 * it herself: the file may hold a pregnancy she deleted on purpose, and nothing
 * in the diary remembers a deleted one.
 */
export function importsPregnanciesByDefault(current: Diary): boolean {
  return Object.keys(current.days).length === 0 && (current.pregnancies ?? []).length === 0;
}

function mergeSymptoms(current: SymptomMap | undefined, incoming: SymptomMap | undefined): SymptomMap {
  return { ...current, ...incoming };
}

/**
 * `pregnancies: false` leaves the file's pregnancies out (the import's choice).
 * Then the days it brings from them count as any other bleeding.
 * `flowIsGuess: true` (a plain list of dates) keeps the flow a day already has.
 */
export function mergeDiaries(
  current: Diary,
  incoming: Diary,
  locale: Locale,
  options: { pregnancies?: boolean; flowIsGuess?: boolean } = {},
): Diary {
  const customSymptoms = [
    ...current.customSymptoms,
    ...incoming.customSymptoms.filter(
      (incomingItem) => !current.customSymptoms.some((currentItem) => currentItem.id === incomingItem.id),
    ),
  ];
  const favoriteSymptomIds = [
    ...new Set([...current.favoriteSymptomIds, ...incoming.favoriteSymptomIds]),
  ];
  const days: Record<string, DayLog> = { ...current.days };
  for (const [iso, log] of Object.entries(incoming.days)) {
    const existing = days[iso] ?? emptyDayLog();
    days[iso] = {
      flow: options.flowIsGuess ? (existing.flow ?? log.flow) : (log.flow ?? existing.flow),
      cervicalMucus: log.cervicalMucus ?? existing.cervicalMucus,
      symptoms: mergeSymptoms(existing.symptoms, log.symptoms),
      ...(log.note ? { note: log.note } : existing.note ? { note: existing.note } : {}),
      // Also the Android move from the device to the host: without this line it would drop every reading.
      ...(log.bbt !== undefined ? { bbt: log.bbt } : existing.bbt !== undefined ? { bbt: existing.bbt } : {}),
    };
  }
  const mergedStarts = [...new Set([...current.periodStarts, ...incoming.periodStarts])];
  // A JSON file can bring pregnancies (a CSV never does): add the ones this diary
  // lacks, except a second one that goes on (only one does at a time).
  const currentPregnancies = current.pregnancies ?? [];
  const goingOn = currentPregnancies.some((item) => !item.end);
  const pregnancies = [
    ...currentPregnancies,
    ...(options.pregnancies === false ? [] : newPregnancies(current, incoming)).filter((item) => item.end || !goingOn),
  ];
  const base = emptyDiary(locale);
  return parseDiary({
    ...base,
    ...current,
    days,
    pregnancies,
    periodStarts: mergedStarts,
    locale: current.locale ?? locale,
    poolOptIn: current.poolOptIn,
    poolContributorKey: current.poolContributorKey,
    poolLastSyncedAt: current.poolLastSyncedAt,
    recoveryEmailSet: current.recoveryEmailSet,
    customSymptoms,
    favoriteSymptomIds,
  });
}

/**
 * The Android move to the host when the account already holds a diary (one left
 * by an earlier move, or used on another device). The days of both are kept.
 * Where they disagree the device wins, since it is the diary in use now: its
 * settings, and its pregnancies as they stand there. A pregnancy that ended on
 * the device must not go on again because the host still has it open; one the
 * device lacks is added, unless it would be a second one going on.
 */
export function combineForMove(remote: Diary, local: Diary): Diary {
  const merged = mergeDiaries(remote, local, local.locale, { pregnancies: false });
  const mine = local.pregnancies ?? [];
  const goingOn = mine.some((item) => !item.end);
  return parseDiary({
    ...merged,
    pregnancies: [...mine, ...newPregnancies(local, remote).filter((item) => item.end || !goingOn)],
    locale: local.locale,
    poolOptIn: local.poolOptIn,
    poolContributorKey: local.poolContributorKey,
    poolLastSyncedAt: local.poolLastSyncedAt,
    favoriteSymptomIds: local.favoriteSymptomIds,
    forecastingEnabled: local.forecastingEnabled,
  });
}
