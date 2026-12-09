export const permissions=['documents:read','findings:read','documents:write','audits:create','findings:review','edits:accept','settings:write','standards:import','users:manage','chat:use','reports:export'] as const;
export type Permission=typeof permissions[number];
export const adminPermissions:Permission[]=[...permissions];
export const viewerPermissions:Permission[]=['documents:read','findings:read'];
