// Map known backend role names to the frontend home paths.
// We include common variants used in backend scripts (e.g. tuteur_pedagogique, rh_entreprise)
export const ROLE_HOME_PATHS = {
  coordinatrice: "/coordinatrice",
  admin: "/coordinatrice",
  // tuteur variants
  tuteur: "/manager",
  tuteur_pedagogique: "/manager",
  // maitre - utilise aussi /manager avec un dashboard spécifique
  maitre_apprentissage: "/manager",
  // rh variants
  rh: "/manager",
  rh_entreprise: "/manager",
  intervenant: "/manager",
  // apprenti
  apprenti: "/learner",
};

export function getRoleHomePath(role) {
  // Return the mapped path for the role, default to apprenti home if unknown.
  return ROLE_HOME_PATHS[role] ?? ROLE_HOME_PATHS.apprenti;
}
