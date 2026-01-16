import { LoadingIcon } from "./icons/Icons";
import "./LoadingScreen.css";

export function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner">
          <LoadingIcon className="spinner-icon" />
        </div>
        <p className="loading-text">Chargement...</p>
      </div>
    </div>
  );
}
