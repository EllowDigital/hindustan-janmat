import { describe, expect, it } from "vitest";
import { canPublish, canAssignRole, validateMedia, mediaLimits } from "@/lib/cms/permissions";
describe("Editorial access and media rules", () => {
  it("journalists cannot publish", () => expect(canPublish("journalist")).toBe(false));
  it("editors can publish", () => expect(canPublish("editor")).toBe(true));
  it("admins cannot assign super admins", () =>
    expect(canAssignRole("admin", "editor", "super_admin", false)).toBe(false));
  it("no staff member can promote themselves", () =>
    expect(canAssignRole("super_admin", "super_admin", "super_admin", true)).toBe(false));
  it("super admins can assign another super admin", () =>
    expect(canAssignRole("super_admin", "editor", "super_admin", false)).toBe(true));
  it("images are limited to 10 MB", () => {
    expect(mediaLimits.image).toBe(10485760);
    expect(validateMedia("image", 10485761)).toBe(false);
  });
  it("videos are limited to 50 MB", () => expect(validateMedia("video", 52428801, 60)).toBe(false));
  it("videos are limited to 120 seconds", () =>
    expect(validateMedia("video", 1024, 121)).toBe(false));
});
