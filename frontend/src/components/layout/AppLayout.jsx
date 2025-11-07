export function AppLayout({ children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Plateforme SIGL</p>
          <h1>Accès aux ressources</h1>
          <p>Authentification centralisée et visibilité par rôle.</p>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
