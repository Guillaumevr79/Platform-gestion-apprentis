import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: "0.0.0.0",
    // Autoriser l'accès via sigl.fr
    allowedHosts: ['sigl.fr', 'localhost', '127.0.0.1'],
    // Désactiver le strict CSP en développement pour éviter les conflits avec les extensions Chrome
    headers: {
      'Content-Security-Policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval';"
    },
    // Permettre l'accès via un nom de domaine personnalisé
    strictPort: false,
    hmr: {
      clientPort: 5173,
      host: 'localhost'
    }
  },
});
