import { describe, expect, it } from "vitest";
import { shouldOpenSponsor } from "./sponsorship";

describe("sponsor click timing", () => {
  it("opens the sponsor on every second click, starting with click two", () => {
    expect([1, 2, 3, 4].map(shouldOpenSponsor)).toEqual([false, true, false, true]);
  });
});
