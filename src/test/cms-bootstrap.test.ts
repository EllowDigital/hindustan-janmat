import { describe, expect, it } from "vitest";
import { isBootstrapEmail, privatePasswordDestination } from "../lib/cms/bootstrap";
describe("Explicit first administrator identity", () => {
  it("rejects setup until the owner configures an email", () =>
    expect(isBootstrapEmail("owner@example.com", undefined)).toBe(false));
  it("rejects a different identity", () =>
    expect(isBootstrapEmail("attacker@example.com", "owner@example.com")).toBe(false));
  it("accepts only the configured normalized identity", () =>
    expect(isBootstrapEmail(" Owner@example.com ", "owner@example.com")).toBe(true));
  it("keeps password setting on the requesting origin", () =>
    expect(privatePasswordDestination("https://news.example.com/admin/setup")).toBe(
      "https://news.example.com/admin/reset-password",
    ));
  it("rejects insecure remote password destinations", () =>
    expect(() => privatePasswordDestination("http://news.example.com")).toThrow());
});
