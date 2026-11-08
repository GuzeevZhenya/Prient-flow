import { describe, expect, it } from "vitest";
import { parseTrackPayload } from "./parseTrackPayload";

describe("parseTrackPayload", () => {
  it("достаёт UUID из track_<uuid>", () => {
    expect(parseTrackPayload("track_11111111-1111-4111-8111-111111111111")).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
  });

  it("отклоняет мусор и пустой payload", () => {
    expect(parseTrackPayload(undefined)).toBeNull();
    expect(parseTrackPayload("")).toBeNull();
    expect(parseTrackPayload("track_not-a-uuid")).toBeNull();
    expect(parseTrackPayload("11111111-1111-4111-8111-111111111111")).toBeNull();
  });
});
