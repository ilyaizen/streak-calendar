/* oxlint-disable anti-slop/no-unknown-parameters, anti-slop/no-runtime-typeof, anti-slop/no-unsafe-dictionary-type -- this module is the JSON import I/O boundary: it decodes untyped input into domain types */

/**
 * Parse and validate user-supplied import JSON (STR-02/STR-04) into the domain
 * shape the `importData` mutation accepts. This module is the I/O boundary for
 * the import file; everything downstream types off `ParsedImportFile`.
 */

export interface ParsedImportFile {
  calendars: ParsedCalendar[];
}

export interface ParsedCalendar {
  name: string;
  colorTheme: string;
  position?: number;
  habits: ParsedHabit[];
}

export interface ParsedHabit {
  name: string;
  timerDuration?: number;
  position?: number;
  completions: ParsedCompletion[];
}

export interface ParsedCompletion {
  completedAt: number;
  /** IANA zone the completion was recorded in; absent for legacy UTC rows. */
  tz?: string;
}

/**
 * A decoded single-level JSON object: string-keyed, values still unparsed and
 * resolved only through the field readers below.
 */
interface UnparsedRecord {
  readonly [key: string]: unknown;
}

/**
 * SAFETY: verifies the value is a non-null, non-array object before the
 * predicate materializes it into `UnparsedRecord`; the runtime check is the
 * contract TypeScript then relies on.
 */
function isRecord(value: unknown): value is UnparsedRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * SAFETY: checks the primitive kind before materializing a string; inside a
 * type predicate the check is the contract.
 */
function isString(value: unknown): value is string {
  return typeof value === "string";
}

/**
 * SAFETY: checks the primitive kind before materializing a number; inside a
 * type predicate the check is the contract.
 */
function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

/** Read a required string field; null means absent or wrong type (invalid). */
function requiredString(record: UnparsedRecord, key: string): string | null {
  const value = record[key];
  if (isString(value)) return value;
  return null;
}

/**
 * Read an optional number field. Absent yields undefined; present and numeric
 * yields the number; present but non-numeric yields null (invalid).
 */
function optionalNumber(record: UnparsedRecord, key: string): number | undefined | null {
  if (!(key in record)) return undefined;
  const value = record[key];
  if (isNumber(value)) return value;
  return null;
}

/**
 * Parse an optional array field element by element. Absent yields undefined
 * (valid "not provided"); present but non-array, or any element failing
 * parseElement, yields null (invalid).
 */
function optionalArrayOf<T>(
  record: UnparsedRecord,
  key: string,
  parseElement: (element: unknown) => T | null,
): T[] | undefined | null {
  if (!(key in record)) return undefined;
  const value = record[key];
  if (!Array.isArray(value)) return null;
  const parsed: T[] = [];
  for (const element of value) {
    const item = parseElement(element);
    if (item === null) return null;
    parsed.push(item);
  }
  return parsed;
}

function parseCompletion(element: unknown): ParsedCompletion | null {
  if (!isRecord(element)) return null;
  const completedAt = optionalNumber(element, "completedAt");
  if (!isNumber(completedAt)) return null;
  const tz = element.tz;
  if (tz === undefined) return { completedAt };
  if (typeof tz !== "string") return null;
  return { completedAt, tz };
}

function parseHabit(element: unknown): ParsedHabit | null {
  if (!isRecord(element)) return null;
  const name = requiredString(element, "name");
  if (name === null) return null;
  const completions = optionalArrayOf(element, "completions", parseCompletion);
  if (!Array.isArray(completions)) return null;
  const timerDuration = optionalNumber(element, "timerDuration");
  if (timerDuration === null) return null;
  const position = optionalNumber(element, "position");
  if (position === null) return null;
  const habit: ParsedHabit = { name, completions };
  if (timerDuration !== undefined) habit.timerDuration = timerDuration;
  if (position !== undefined) habit.position = position;
  return habit;
}

function parseCalendar(element: unknown): ParsedCalendar | null {
  if (!isRecord(element)) return null;
  const name = requiredString(element, "name");
  if (name === null) return null;
  const colorTheme = requiredString(element, "colorTheme");
  if (colorTheme === null) return null;
  const habits = optionalArrayOf(element, "habits", parseHabit);
  if (!Array.isArray(habits)) return null;
  const position = optionalNumber(element, "position");
  if (position === null) return null;
  const calendar: ParsedCalendar = { name, colorTheme, habits };
  if (position !== undefined) calendar.position = position;
  return calendar;
}

/** Parse an untyped import payload; null means the file structure is invalid. */
export function parseImportFile(payload: unknown): ParsedImportFile | null {
  if (!isRecord(payload)) return null;
  const calendars = optionalArrayOf(payload, "calendars", parseCalendar);
  if (!Array.isArray(calendars)) return null;
  return { calendars };
}

/** Total completion rows in a parsed import file, for progress reporting. */
export function countImportCompletions(parsed: ParsedImportFile): number {
  return parsed.calendars.reduce(
    (sum, calendar) =>
      sum + calendar.habits.reduce((habitSum, habit) => habitSum + habit.completions.length, 0),
    0,
  );
}
