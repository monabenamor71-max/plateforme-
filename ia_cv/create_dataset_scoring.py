# create_dataset_scoring.py
# Génère dataset_scoring.csv avec 8 colonnes

import pandas as pd
import sys
import os
sys.path.append(os.path.dirname(__file__))

from extract_cv import extraire_infos_cv
from score_expert import calculer_score

CRITERES = {
    "ville": "Tunis",
    "age_min": 22,
    "age_max": 55,
    "exp_min": 2,
    "sexe": "tous"
}

OUTPUT_CSV = "dataset_scoring.csv"
DOSSIER_CV = "uploads/cv"

def detecter_diplome(infos):
    texte_brut = infos.get("texte_brut", "").lower()
    mots_cles = ["master", "licence", "doctorat", "ingénieur", "bachelor", "bac+5", "bac+3", "diplôme", "diplome"]
    return 1 if any(mot in texte_brut for mot in mots_cles) else 0

if not os.path.exists(DOSSIER_CV):
    os.makedirs(DOSSIER_CV)
    print(f"Dossier '{DOSSIER_CV}' créé.")
    exit()

fichiers = [f for f in os.listdir(DOSSIER_CV) if f.endswith(".pdf")]

if len(fichiers) == 0:
    print(f"Aucun fichier PDF trouvé dans '{DOSSIER_CV}'.")
    exit()

print(f"{len(fichiers)} CVs trouvés...\n")

rows = []

for i, filename in enumerate(fichiers, 1):
    chemin = os.path.join(DOSSIER_CV, filename)
    print(f"[{i}/{len(fichiers)}] {filename}", end=" → ")

    try:
        infos = extraire_infos_cv(chemin)
        resultat = calculer_score(infos, CRITERES)

        ville_ok = 1 if infos.get("ville") == CRITERES["ville"] else 0
        age = infos.get("age") or 0
        age_ok = 1 if CRITERES["age_min"] <= age <= CRITERES["age_max"] else 0
        exp = infos.get("experience") or 0
        exp_ok = 1 if exp >= CRITERES["exp_min"] else 0
        nb_skills = len(infos.get("skills") or [])
        nb_certifications = len(infos.get("certifications") or [])
        nb_langues = len(infos.get("langues") or [])
        diplome_ok = detecter_diplome(infos)
        sexe_ok = 1 if CRITERES["sexe"] == "tous" or infos.get("sexe") == CRITERES["sexe"] else 0
        label = 1 if resultat["score_final"] >= 70 else 0

        rows.append({
            "fichier": filename,
            "ville_ok": ville_ok,
            "age_ok": age_ok,
            "exp_ok": exp_ok,
            "nb_skills": nb_skills,
            "nb_certifications": nb_certifications,
            "nb_langues": nb_langues,
            "diplome_ok": diplome_ok,
            "sexe_ok": sexe_ok,
            "score": resultat["score_final"],
            "label": label
        })

        print(f"score={resultat['score_final']} | skills:{nb_skills} | certif:{nb_certifications} | langues:{nb_langues} | diplome:{diplome_ok}")

    except Exception as e:
        print(f"ERREUR: {e}")

df = pd.DataFrame(rows)
df.to_csv(OUTPUT_CSV, index=False)

print(f"\n✅ Dataset créé : {OUTPUT_CSV}")
print(f"   Total : {len(df)} CVs")
print(f"   Colonnes : {list(df.columns)}")