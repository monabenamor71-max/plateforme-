# create_fake_csv_complet.py
import pandas as pd
import random

random.seed(42)

data = []

for i in range(200):
    # Générer des features avec des règles logiques
    nb_skills = random.randint(0, 15)
    nb_certifications = random.randint(0, 5)
    nb_langues = random.randint(0, 3)
    diplome_ok = random.choice([0, 1])
    ville_ok = random.choice([0, 1])
    age_ok = random.choice([0, 1])
    exp_ok = random.choice([0, 1])
    sexe_ok = random.choice([0, 1])
    
    # Calculer un score basé sur les features (relation logique)
    score = 0
    score += ville_ok * 10
    score += age_ok * 15
    score += exp_ok * 20
    score += min(nb_skills * 2, 30)
    score += nb_certifications * 5
    score += nb_langues * 3
    score += diplome_ok * 10
    score += sexe_ok * 0  # Sexe n'influence pas le score
    
    # Le label dépend du score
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

print(f"✅ Dataset créé avec {len(data)} lignes")
print(f"📊 Colonnes : {list(df.columns)}")
print(f"\n📊 Distribution des labels:")
print(f"   Acceptés (1) : {df['label'].sum()} ({df['label'].mean()*100:.0f}%)")
print(f"   Refusés (0)  : {(df['label']==0).sum()} ({(1-df['label'].mean())*100:.0f}%)")