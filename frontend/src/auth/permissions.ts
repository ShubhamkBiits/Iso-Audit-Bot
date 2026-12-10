export const permissions = [
  'documents:read', 'findings:read', 'documents:write', 'audits:create', 'audits:read',
  'findings:review', 'edits:accept', 'organisation:read', 'organisation:write',
  'standards:import', 'users:manage', 'chat:use', 'reports:export',
] as const

export type Permission = (typeof permissions)[number]
export const adminPermissions: Permission[] = [...permissions]
export const auditorPermissions: Permission[] = [
  'documents:read', 'documents:write', 'audits:create', 'audits:read', 'findings:read',
  'findings:review', 'edits:accept', 'chat:use', 'reports:export',
]
export const viewerPermissions: Permission[] = ['documents:read', 'audits:read', 'findings:read']
