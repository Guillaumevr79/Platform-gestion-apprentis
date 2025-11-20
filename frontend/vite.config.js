import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { 
    port: 5173, 
    host: "0.0.0.0",
    // Désactiver le strict CSP en développement pour éviter les conflits avec les extensions Chrome
    headers: {
      'Content-Security-Policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval';"
    }
  },
});
