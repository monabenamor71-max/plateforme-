# create_dataset_scoring.py
# Parcourt tous les CVs PDF dans uploads/cv/
# Extrait les infos, calcule les scores expert
# Produit dataset_scoring.csv pour entraîner les modèles de scoring

import pandas as pd
import sys
import os
sys.path.append(os.path.dirname(__file__))

from extract_cv import extraire_infos_cv
from score_expert import calculer_score

# ── Critères admin par défaut ──────────────────────────────
CRITERES = {
    "ville": "Tunis",
    "age_min": 22,
    "age_max": 55,
    "exp_min": 2,
    "sexe": "tous"
}

OUTPUT_CSV  = "dataset_scoring.csv"
DOSSIER_CV  = "uploads/cv"

# ── Vérification dossier ───────────────────────────────────
if not os.path.exists(DOSSIER_CV):
    os.makedirs(DOSSIER_CV)
    print(f"Dossier '{DOSSIER_CV}' créé.")
    print("Placez vos CVs en format PDF dans ce dossier, puis relancez.")
    exit()

fichiers = [f for f in os.listdir(DOSSIER_CV) if f.endswith(".pdf")]

if len(fichiers) == 0:
    print(f"Aucun fichier PDF trouvé dans '{DOSSIER_CV}'.")
    print("Ajoutez des CVs PDF puis relancez.")
    exit()

print(f"{len(fichiers)} CVs trouvés dans '{DOSSIER_CV}'...")
print(f"Critères utilisés : {CRITERES}\n")

# ── Traitement des CVs ─────────────────────────────────────
rows = []
erreurs = []

for i, filename in enumerate(fichiers, 1):
    chemin = os.path.join(DOSSIER_CV, filename)
    print(f"[{i}/{len(fichiers)}] {filename}", end=" → ")

    try:
        infos = extraire_infos_cv(chemin)
        resultat = calculer_score(infos, CRITERES)

        ville_ok  = 1 if infos.get("ville") == CRITERES["ville"] else 0
        age       = infos.get("age") or 0
        age_ok    = 1 if CRITERES["age_min"] <= age <= CRITERES["age_max"] else 0
        exp       = infos.get("experience") or 0
        exp_ok    = 1 if exp >= CRITERES["exp_min"] else 0
        nb_skills = len(infos.get("skills") or [])
        sexe_ok   = 1 if CRITERES["sexe"] == "tous" or infos.get("sexe") == CRITERES["sexe"] else 0
        label     = 1 if resultat["score_final"] >= 70 else 0

        rows.append({
            "fichier":   filename,
            "ville_ok":  ville_ok,
            "age_ok":    age_ok,
            "exp_ok":    exp_ok,
            "nb_skills": nb_skills,
            "sexe_ok":   sexe_ok,
            "score":     resultat["score_final"],
            "label":     label
        })

        statut = "✅ ACCEPTÉ" if label == 1 else "❌ REFUSÉ"
        print(f"score={resultat['score_final']} → {statut}")

    except Exception as e:
        erreurs.append(filename)
        print(f"ERREUR : {e}")

# ── Sauvegarde ─────────────────────────────────────────────
if len(rows) == 0:
    print("\nAucune donnée extraite. Vérifiez vos CVs PDF.")
    exit()

df = pd.DataFrame(rows)
df.to_csv(OUTPUT_CSV, index=False)

print(f"\n{'='*45}")
print(f"✅ Dataset créé : {OUTPUT_CSV}")
print(f"   Total       : {len(df)} CVs traités")
print(f"   Acceptés    : {df['label'].sum()} ({df['label'].mean()*100:.0f}%)")
print(f"   Refusés     : {(df['label']==0).sum()}")
if erreurs:
    print(f"   Erreurs     : {len(erreurs)} fichiers ignorés")
