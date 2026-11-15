export type StaffRole = "journalist" | "editor" | "admin" | "super_admin";
export const staffRoles: StaffRole[] = ["journalist", "editor", "admin", "super_admin"];
export function canPublish(role: StaffRole) {
  return role !== "journalist";
}
export function canAdminister(role: StaffRole) {
  return role === "admin" || role === "super_admin";
}
export function canAssignRole(
  actor: StaffRole,
  target: StaffRole | null,
  next: StaffRole,
  isSelf: boolean,
) {
  if (isSelf) return false;
  return (
    actor === "super_admin" ||
    (actor === "admin" &&
      target !== "admin" &&
      target !== "super_admin" &&
      (next === "journalist" || next === "editor"))
  );
}
export const mediaLimits = { image: 10 * 1024 * 1024, video: 50 * 1024 * 1024, videoSeconds: 120 };
export function validateMedia(type: "image" | "video", bytes: number, duration = 0) {
  return (
    bytes > 0 &&
    bytes <= mediaLimits[type] &&
    (type !== "video" || duration <= mediaLimits.videoSeconds)
  );
}
