/**
 * Utilitaire pour télécharger des fichiers avec authentification
 */

/**
 * Télécharge un fichier depuis l'API avec authentification
 * @param {string} fileUrl - URL complète du fichier (ex: /api/uploads/download/filename.pdf)
 * @param {string} fileName - Nom du fichier pour le téléchargement
 * @param {string} token - Token JWT d'authentification
 * @returns {Promise<void>}
 */
export async function downloadFile(fileUrl, fileName, token) {
  try {
    // Extraire le chemin après /api
    const path = fileUrl.replace(/^.*\/api/, '');
    
    const response = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:8000/api"}${path}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Erreur lors du téléchargement du fichier');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'fichier';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (err) {
    console.error('Erreur lors du téléchargement:', err);
    throw new Error('Impossible de télécharger le fichier');
  }
}
