# main.py
# API FastAPI — Analyse de CVs et scoring d'experts avec pondération personnalisable
# Démarrer avec : uvicorn main:app --reload --port 8001

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
import joblib
import numpy as np
import os
import shutil
import uuid

from extract_cv import extraire_infos_cv, extraire_photo
from score_expert import calculer_score

app = FastAPI(
    title="IA CV API",
    description="API d'analyse de CVs et scoring d'experts avec pondération dynamique",
    version="1.3.0"
)

# CORS pour permettre les appels depuis le frontend (admin)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Chargement des modèles au démarrage ───────────────────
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
# ENDPOINT 2 : Analyse simple d'un CV (avec critères fixes)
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
    """
    Upload un CV en PDF.
    Retourne : catégorie détectée, score, décision, détails.
    """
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
# ENDPOINT 2bis : Extraire uniquement les infos du CV (sans scoring)
# ═══════════════════════════════════════════════════════════
@app.post("/extract-infos-only")
async def extract_infos_only(file: UploadFile = File(...)):
    """
    Extrait uniquement les informations structurées du CV (ville, âge, expérience, compétences, etc.)
    sans calculer de score ni de catégorie.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(400, "Seuls les fichiers PDF sont acceptés")

    temp_path = f"uploads/temp/{uuid.uuid4()}.pdf"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        infos = extraire_infos_cv(temp_path)
        # On retire le texte brut pour alléger la réponse
        infos_sans_texte = {k: v for k, v in infos.items() if k != "texte_brut"}
        return infos_sans_texte
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# ═══════════════════════════════════════════════════════════
# ENDPOINT 3 : Comparer plusieurs experts (avec modèle ML)
# ═══════════════════════════════════════════════════════════
@app.post("/compare-experts")
async def compare_experts(data: dict):
    if not model_scoring:
        raise HTTPException(503, "Modèle scoring non disponible")

    experts  = data.get("experts", [])
    criteres = data.get("criteres", {})

    if not experts:
        raise HTTPException(400, "Liste 'experts' vide")

    resultats = []
    for expert in experts:
        infos = expert.get("infos", {})

        ville_ok  = 1 if infos.get("ville") == criteres.get("ville") else 0
        age       = infos.get("age") or 0
        age_ok    = 1 if criteres.get("age_min", 0) <= age <= criteres.get("age_max", 99) else 0
        exp       = infos.get("experience") or 0
        exp_ok    = 1 if exp >= criteres.get("exp_min", 0) else 0
        nb_skills = len(infos.get("skills") or [])
        sexe_ok   = 1 if criteres.get("sexe", "tous") == "tous" \
                       or infos.get("sexe") == criteres.get("sexe") else 0

        features = np.array([[ville_ok, age_ok, exp_ok, nb_skills, sexe_ok]])
        proba    = model_scoring.predict_proba(features)[0][1]
        score_ml = round(proba * 100, 1)

        resultats.append({
            "expert_id":  expert.get("id"),
            "nom":        expert.get("nom"),
            "score_ml":   score_ml,
            "decision":   "ACCEPTER" if score_ml >= 70 else "REFUSER",
            "details": {
                "ville_ok":  ville_ok,
                "age_ok":    age_ok,
                "exp_ok":    exp_ok,
                "nb_skills": nb_skills,
                "sexe_ok":   sexe_ok
            }
        })

    resultats.sort(key=lambda x: x["score_ml"], reverse=True)
    return {
        "total":      len(resultats),
        "acceptes":   sum(1 for r in resultats if r["decision"] == "ACCEPTER"),
        "refuses":    sum(1 for r in resultats if r["decision"] == "REFUSER"),
        "classement": resultats
    }


# ═══════════════════════════════════════════════════════════
# ENDPOINT 4 : Score manuel (règles métier, sans IA)
# ═══════════════════════════════════════════════════════════
@app.post("/score-manuel")
async def score_manuel(data: dict):
    infos    = data.get("infos", {})
    criteres = data.get("criteres", {})
    resultat = calculer_score(infos, criteres)
    return resultat


# ═══════════════════════════════════════════════════════════
# ENDPOINT 5 : Score d'un CV avec poids personnalisés
# ═══════════════════════════════════════════════════════════
@app.post("/score-cv-with-weights")
async def score_cv_with_weights(
    file: UploadFile = File(...),
    ville_cible: str = Form(""),
    age_min: int = Form(18),
    age_max: int = Form(60),
    exp_min: int = Form(0),
    sexe_prefere: str = Form("tous"),
    poids_ville: float = Form(20.0),
    poids_age: float = Form(20.0),
    poids_exp: float = Form(25.0),
    poids_skills: float = Form(25.0),
    poids_sexe: float = Form(10.0)
):
    """
    Calcule un score pour un CV avec des poids personnalisés.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(400, "Seuls les fichiers PDF sont acceptés")

    temp_path = f"uploads/temp/{uuid.uuid4()}.pdf"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        infos = extraire_infos_cv(temp_path)

        ville_ok = 1 if (ville_cible and infos.get("ville") == ville_cible) else (0 if ville_cible else 1)
        age = infos.get("age") or 0
        age_ok = 1 if (age_min <= age <= age_max) else 0
        exp = infos.get("experience") or 0
        exp_ok = 1 if exp >= exp_min else 0
        nb_skills = len(infos.get("skills") or [])
        nb_skills_norm = min(nb_skills / 10.0, 1.0)
        sexe_ok = 1 if (sexe_prefere == "tous" or infos.get("sexe") == sexe_prefere) else 0

        score_brut = None
        if model_scoring:
            features = np.array([[ville_ok, age_ok, exp_ok, nb_skills, sexe_ok]])
            proba = model_scoring.predict_proba(features)[0][1]
            score_brut = round(proba * 100, 1)

        somme_poids = poids_ville + poids_age + poids_exp + poids_skills + poids_sexe
        if somme_poids == 0:
            somme_poids = 1

        score_pondere = round(
            (poids_ville / somme_poids) * (ville_ok * 100) +
            (poids_age / somme_poids) * (age_ok * 100) +
            (poids_exp / somme_poids) * (exp_ok * 100) +
            (poids_skills / somme_poids) * (nb_skills_norm * 100) +
            (poids_sexe / somme_poids) * (sexe_ok * 100), 1
        )

        categorie = None
        if model_categorie and infos.get("texte_brut"):
            try:
                categorie = model_categorie.predict([infos["texte_brut"]])[0]
            except Exception:
                pass

        return {
            "nom_fichier": file.filename,
            "categorie": categorie,
            "score_brut": score_brut,
            "score_pondere": score_pondere,
            "detail_indicateurs": {
                "ville_ok": ville_ok,
                "age_ok": age_ok,
                "exp_ok": exp_ok,
                "nb_skills": nb_skills,
                "sexe_ok": sexe_ok
            },
            "poids_utilises": {
                "ville": poids_ville,
                "age": poids_age,
                "exp": poids_exp,
                "skills": poids_skills,
                "sexe": poids_sexe
            },
            "criteres_fixes": {
                "ville_cible": ville_cible,
                "age_min": age_min,
                "age_max": age_max,
                "exp_min": exp_min,
                "sexe_prefere": sexe_prefere
            },
            "infos_extraites": {
                "ville": infos.get("ville"),
                "age": infos.get("age"),
                "experience": infos.get("experience"),
                "skills": infos.get("skills"),
                "sexe": infos.get("sexe"),
                "certifications": infos.get("certifications"),
                "langues": infos.get("langues"),
                "domaine": infos.get("domaine")
            }
        }
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# ═══════════════════════════════════════════════════════════
# ENDPOINT 6 : Extraction de la photo d'un CV
# ═══════════════════════════════════════════════════════════
@app.post("/extract-photo")
async def extract_photo_endpoint(file: UploadFile = File(...)):
    """
    Extrait la photo d'un CV PDF.
    Retourne la photo en base64 ou une indication qu'aucune photo n'a été trouvée.
    """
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


# ═══════════════════════════════════════════════════════════
# ENDPOINT 7 : Score ML direct à partir des features binaires
# ═══════════════════════════════════════════════════════════
@app.post("/score-ml")
async def score_ml(
    ville_ok: int = Form(...),
    age_ok: int = Form(...),
    exp_ok: int = Form(...),
    nb_skills: int = Form(...),
    sexe_ok: int = Form(...)
):
    """
    Calcule un score (0-100) à partir des indicateurs binaires.
    Utilise le modèle ML chargé (RandomForest/GradientBoosting).
    """
    if model_scoring is None:
        raise HTTPException(503, "Modèle scoring non disponible")
    
    features = np.array([[ville_ok, age_ok, exp_ok, nb_skills, sexe_ok]])
    proba = model_scoring.predict_proba(features)[0][1]   # probabilité d'acceptation
    score = round(proba * 100, 1)
    decision = "ACCEPTER" if score >= 70 else "REFUSER"
    
    return {
        "score": score,
        "decision": decision,
        "probabilite_acceptation": round(proba, 3),
        "features": {
            "ville_ok": ville_ok,
            "age_ok": age_ok,
            "exp_ok": exp_ok,
            "nb_skills": nb_skills,
            "sexe_ok": sexe_ok
        }
    }


# ═══════════════════════════════════════════════════════════
# ENDPOINTS de configuration (pour l'admin)
# ═══════════════════════════════════════════════════════════
@app.get("/config")
async def get_config():
    """Retourne la configuration actuelle (poids par défaut)"""
    return {
        "poids_competences": 8,
        "poids_experience": 5,
        "bonus_diplome": 15,
        "seuil_accepte": 70,
        "seuil_pending": 40,
        "age_min": 18,
        "age_max": 60,
        "sexe_prefere": "tous",
        "localisations_acceptees": ["Toute la Tunisie"],
        "experience_min_ans": 0
    }


@app.post("/config")
async def update_config(config: dict):
    """Sauvegarde la configuration (simulation)"""
    print("Configuration reçue :", config)
    return {"status": "ok", "message": "Configuration sauvegardée (simulation)"}


# ── Démarrage (si exécuté directement) ─────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)