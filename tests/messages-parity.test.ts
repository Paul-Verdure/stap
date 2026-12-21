import en from "@stap/core/messages/en.json";
import fr from "@stap/core/messages/fr.json";
import { describe, expect, it } from "vitest";

// Both clients (next-intl on the web, use-intl in the native app) read these
// catalogs; a key missing from one locale shows up as a raw key at runtime.
function keys(node: unknown, prefix = ""): string[] {
  if (typeof node !== "object" || node === null) return [prefix];
  return Object.entries(node).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("message catalogs", () => {
  it("en and fr declare the same keys", () => {
    expect(keys(fr).sort()).toEqual(keys(en).sort());
  });
});
