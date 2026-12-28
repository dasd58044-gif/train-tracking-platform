export const ROLES = [
  "super_admin",
  "admin",
  "timetable_editor",
  "tracking_operator",
  "data_reviewer",
  "support_agent",
] as const;

export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "dashboard:read",
  "users:read",
  "roles:manage",
  "stations:read",
  "stations:write",
  "stations:publish",
  "trains:read",
  "trains:write",
  "trains:publish",
  "timetable:read",
  "timetable:write",
  "timetable:publish",
  "fares:read",
  "fares:write",
  "fares:publish",
  "tracking:read",
  "tracking:ingest",
  "tracking:verify",
  "tracking:publish",
  "imports:read",
  "imports:run",
  "audit:read",
  "reports:moderate",
  "ads:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  "dashboard:read", "users:read",
  "stations:read", "stations:write", "stations:publish",
  "trains:read", "trains:write", "trains:publish",
  "timetable:read", "timetable:write", "timetable:publish",
  "fares:read", "fares:write", "fares:publish",
  "tracking:read", "tracking:verify", "tracking:publish",
  "imports:read", "imports:run", "audit:read", "reports:moderate", "ads:manage",
];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  timetable_editor: [
    "dashboard:read", "stations:read", "trains:read",
    "timetable:read", "timetable:write", "fares:read",
  ],
  tracking_operator: [
    "dashboard:read", "trains:read", "stations:read",
    "tracking:read", "tracking:ingest", "tracking:verify",
  ],
  data_reviewer: [
    "dashboard:read", "stations:read", "trains:read",
    "timetable:read", "fares:read", "tracking:read", "reports:moderate",
  ],
  support_agent: [
    "dashboard:read", "users:read", "stations:read",
    "trains:read", "tracking:read",
  ],
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

export function permissionsForRoles(roleNames: readonly string[]): Permission[] {
  const permissions = new Set<Permission>();

  for (const roleName of roleNames) {
    if (!isRole(roleName)) continue;
    for (const permission of ROLE_PERMISSIONS[roleName]) permissions.add(permission);
  }

  return [...permissions];
}

export function hasPermission(
  roleNames: readonly string[],
  permission: Permission,
): boolean {
  return permissionsForRoles(roleNames).includes(permission);
}