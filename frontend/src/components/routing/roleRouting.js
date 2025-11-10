export const ROLE_HOME_PATHS = {
  coordinatrice: "/admin",
  tuteur: "/manager",
  maitre_apprentissage: "/manager",
  rh: "/manager",
  apprenti: "/learner",
};

export function getRoleHomePath(role) {
  return ROLE_HOME_PATHS[role] ?? ROLE_HOME_PATHS.learner;
}
