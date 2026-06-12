# create_complete_csv.py
import pandas as pd
import random

random.seed(42)

data = []

for i in range(200):
    # Features
    ville_ok = random.choice([0, 1])
    age_ok = random.choice([0, 1])
    exp_ok = random.choice([0, 1])
    nb_skills = random.randint(0, 15)
    nb_certifications = random.randint(0, 5)    # ← NOUVEAU
    nb_langues = random.randint(0, 3)           # ← NOUVEAU
    diplome_ok = random.choice([0, 1])          # ← NOUVEAU
    sexe_ok = random.choice([0, 1])
    
    # Calcul du score (logique)
    score = 0
    score += ville_ok * 10
    score += age_ok * 15
    score += exp_ok * 20
    score += min(nb_skills * 2, 30)
    score += nb_certifications * 5
    score += nb_langues * 4
    score += diplome_ok * 12
    score += sexe_ok * 0
    
    label = 1 if score >= 50 else 0
    
    data.append({
        "fichier": f"cv_{i}.pdf",
        "ville_ok": ville_ok,
        "age_ok": age_ok,
        "exp_ok": exp_ok,
        "nb_skills": nb_skills,
        "nb_certifications": nb_certifications,
        "nb_langues": nb_langues,
        "diplome_ok": diplome_ok,
        "sexe_ok": sexe_ok,
        "score": score,
        "label": label
    })

df = pd.DataFrame(data)
df.to_csv("dataset_scoring.csv", index=False)

print("✅ Fichier dataset_scoring.csv créé !")
print(f"📊 Colonnes : {list(df.columns)}")
print(f"📊 Lignes : {len(df)}")
print(f"\n📊 Aperçu des 3 premières lignes :")
print(df.head(3))