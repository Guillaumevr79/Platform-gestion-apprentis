export const ROLE_HOME_PATHS = {
  admin: "/admin",
  manager: "/manager",
  learner: "/learner",
};

export function getRoleHomePath(role) {
  return ROLE_HOME_PATHS[role] ?? ROLE_HOME_PATHS.learner;
}
