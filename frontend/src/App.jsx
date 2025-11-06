export default function App(){
  return (
    <div style={{padding:24}}>
      <h1>Bienvenue sur l’espace SIGL 🚀</h1>
      <p>Frontend prêt à communiquer avec le backend FastAPI.</p>
      <p>API: <code>{import.meta.env.VITE_API_URL || "http://localhost:8000"}</code></p>
    </div>
  );
}
