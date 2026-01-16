let unauthorizedHandler = null;
let handlingUnauthorized = false;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function clearUnauthorizedHandler(handler) {
  if (unauthorizedHandler === handler) {
    unauthorizedHandler = null;
  }
}

export async function notifyUnauthorized() {
  if (!unauthorizedHandler || handlingUnauthorized) {
    return;
  }

  handlingUnauthorized = true;
  try {
    await unauthorizedHandler();
  } catch (error) {
    console.warn("Erreur lors de la déconnexion automatique", error);
  } finally {
    handlingUnauthorized = false;
  }
}
