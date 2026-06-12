# main.py
# API FastAPI — Analyse de CVs et scoring d'experts
# Démarrer avec : uvicorn main:app --reload --port 8001

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
import joblib
import numpy as np
import os
import shutil
import uuid
import json

from extract_cv import extraire_infos_cv, extraire_photo
from score_expert import calculer_score

app = FastAPI(
    title="IA CV API",
    description="API d'analyse de CVs et scoring d'experts",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Chargement des modèles ───────────────────
model_categorie = None
model_scoring   = None

try:
    model_categorie = joblib.load("best_model.pkl")
    print("✅ best_model.pkl chargé (catégories CV)")
except Exception as e:
    print(f"⚠️ best_model.pkl non disponible : {e}")

try:
    model_scoring = joblib.load("model_scoring.pkl")
    print("✅ model_scoring.pkl chargé (scoring experts)")
except Exception as e:
    print(f"⚠️ model_scoring.pkl non disponible : {e}")

# Dossier temporaire
os.makedirs("uploads/temp", exist_ok=True)


# ═══════════════════════════════════════════════════════════
# ENDPOINT 1 : Santé
# ═══════════════════════════════════════════════════════════
@app.get("/")
def root():
    return {
        "status": "ok",
        "modeles": {
            "categorie": model_categorie is not None,
            "scoring":   model_scoring is not None
        }
    }


# ═══════════════════════════════════════════════════════════
# ENDPOINT 2 : Analyse complète d'un CV
# ═══════════════════════════════════════════════════════════
@app.post("/analyze-cv")
async def analyze_cv(
    file: UploadFile = File(...),
    ville: str = Form("Tunis"),
    age_min: int = Form(22),
    age_max: int = Form(55),
    exp_min: int = Form(2),
    sexe: str = Form("tous")
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(400, "Seuls les fichiers PDF sont acceptés")

    temp_path = f"uploads/temp/{uuid.uuid4()}.pdf"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        infos = extraire_infos_cv(temp_path)
        criteres = {
            "ville": ville,
            "age_min": age_min,
            "age_max": age_max,
            "exp_min": exp_min,
            "sexe": sexe
        }
        scoring = calculer_score(infos, criteres)

        categorie = None
        if model_categorie and infos.get("texte_brut"):
            try:
                categorie = model_categorie.predict([infos["texte_brut"]])[0]
            except Exception:
                pass

        return {
            "fichier":   file.filename,
            "infos":     {k: v for k, v in infos.items() if k != "texte_brut"},
            "categorie": categorie,
            "scoring":   scoring
        }
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# ═══════════════════════════════════════════════════════════
# ENDPOINT 3 : Score ML (7 features, sans sexe) - SEUIL 70
# ═══════════════════════════════════════════════════════════
@app.post("/score-ml")
async def score_ml(
    ville_ok: int = Form(...),
    age_ok: int = Form(...),
    exp_ok: int = Form(...),
    nb_skills: int = Form(...),
    nb_certifications: int = Form(0),
    nb_langues: int = Form(0),
    diplome_ok: int = Form(0)
):
    """
    Calcule un score (0-100) à partir des 7 indicateurs.
    Utilise le modèle Gradient Boosting.
    Seuil d'acceptation : 70/100
    """
    if model_scoring is None:
        raise HTTPException(503, "Modèle scoring non disponible")
    
    # Normalisation
    nb_skills_norm = min(nb_skills, 15)
    nb_certifications_norm = min(nb_certifications, 5)
    nb_langues_norm = min(nb_langues, 5)
    
    features = np.array([[
        ville_ok, age_ok, exp_ok, nb_skills_norm, 
        nb_certifications_norm, nb_langues_norm, diplome_ok
    ]])
    
    proba = model_scoring.predict_proba(features)[0][1]
    score = round(proba * 100, 1)
    decision = "ACCEPTER" if score >= 70 else "REFUSER"  # ← SEUIL 70
    
    return {
        "score": score,
        "decision": decision,
        "probabilite_acceptation": round(proba, 3),
        "features": {
            "ville_ok": ville_ok,
            "age_ok": age_ok,
            "exp_ok": exp_ok,
            "nb_skills": nb_skills_norm,
            "nb_certifications": nb_certifications_norm,
            "nb_langues": nb_langues_norm,
            "diplome_ok": diplome_ok
        }
    }


# ═══════════════════════════════════════════════════════════
# ENDPOINT 4 : Extraction de la photo
# ═══════════════════════════════════════════════════════════
@app.post("/extract-photo")
async def extract_photo_endpoint(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(400, "Seuls les fichiers PDF sont acceptés")
    
    temp_path = f"uploads/temp/{uuid.uuid4()}.pdf"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    try:
        result = extraire_photo(temp_path)
        return result
    except Exception as e:
        print(f"Erreur extraction photo: {e}")
        return {"photo_base64": None, "photo_format": None, "photo_trouvee": False}
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# ── Démarrage ──────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)