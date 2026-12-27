import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("keeps a normal path with query and hash", () => {
    expect(safeRedirectPath("/calendars/abc?view=year#top")).toBe("/calendars/abc?view=year#top");
  });

  it.each([
    "//evil",
    "//evil.com/path",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "https://evil.com",
    "http://evil.com/calendar",
    "javascript:alert(1)",
    "calendar",
    "",
    null,
    undefined,
  ])("rejects %j", (input) => {
    expect(safeRedirectPath(input)).toBe("/calendar");
  });
});
