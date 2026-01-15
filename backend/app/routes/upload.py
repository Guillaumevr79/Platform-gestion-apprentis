"""
Routes pour l'upload et le téléchargement de fichiers.
"""
import os
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse
from typing import Optional

from app.dependencies.auth import get_current_user
from app.db.sql_models import User

router = APIRouter()

# Dossier de stockage des fichiers
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Extensions autorisées
ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", 
    ".ppt", ".pptx", ".txt", ".zip", ".jpg", 
    ".jpeg", ".png"
}

def get_file_extension(filename: str) -> str:
    """Récupère l'extension du fichier"""
    return Path(filename).suffix.lower()

def is_allowed_file(filename: str) -> bool:
    """Vérifie si le fichier est autorisé"""
    return get_file_extension(filename) in ALLOWED_EXTENSIONS


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload un fichier et retourne son URL
    """
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Aucun fichier fourni"
        )
    
    # Vérifier l'extension
    if not is_allowed_file(file.filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Type de fichier non autorisé. Extensions acceptées: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Vérifier la taille (max 50MB)
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:  # 50MB
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Fichier trop volumineux (max 50MB)"
        )
    
    # Générer un nom de fichier unique
    file_extension = get_file_extension(file.filename)
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / unique_filename
    
    # Sauvegarder le fichier
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Retourner l'URL du fichier
    return {
        "file_url": f"/api/uploads/download/{unique_filename}",
        "file_name": file.filename,
        "file_size": len(content)
    }


@router.get("/download/{filename}")
async def download_file(
    filename: str,
    current_user: User = Depends(get_current_user)
):
    """
    Télécharge un fichier
    """
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Fichier non trouvé"
        )
    
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type="application/octet-stream"
    )
