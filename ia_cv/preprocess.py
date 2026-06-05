# preprocess.py
# Nettoie le dataset Kaggle Resume (UpdatedResumeDataSet.csv)
# et produit resume_clean.csv prêt pour l'entraînement NLP

import pandas as pd
import re
import os

INPUT_FILE  = "UpdatedResumeDataSet.csv"
OUTPUT_FILE = "resume_clean.csv"


def nettoyer_texte(texte: str) -> str:
    """Supprime les caractères spéciaux, URLs, ponctuation excessive"""
    if not isinstance(texte, str):
        return ""
    # Supprimer URLs
    texte = re.sub(r'http\S+|www\.\S+', '', texte)
    # Supprimer emails
    texte = re.sub(r'\S+@\S+', '', texte)
    # Supprimer numéros de téléphone
    texte = re.sub(r'\+?\d[\d\s\-]{8,}', '', texte)
    # Garder lettres, chiffres, espaces
    texte = re.sub(r'[^a-zA-Z0-9\s]', ' ', texte)
    # Espaces multiples → un seul
    texte = re.sub(r'\s+', ' ', texte).strip()
    return texte.lower()


def main():
    if not os.path.exists(INPUT_FILE):
        print(f"ERREUR : {INPUT_FILE} introuvable.")
        print("Téléchargez-le depuis : https://www.kaggle.com/datasets/gauravduttakiit/resume-dataset")
        return

    print(f"Lecture de {INPUT_FILE}...")
    df = pd.read_csv(INPUT_FILE)
    print(f"  → {len(df)} lignes, colonnes : {list(df.columns)}")

    # Renommer les colonnes si nécessaire
    df.columns = [c.strip() for c in df.columns]
    if "Resume_str" in df.columns:
        df.rename(columns={"Resume_str": "Resume"}, inplace=True)
    if "Category" not in df.columns or "Resume" not in df.columns:
        print("ERREUR : colonnes 'Category' et 'Resume' attendues")
        return

    # Supprimer les lignes vides
    df = df.dropna(subset=["Category", "Resume"])
    df = df[df["Resume"].str.len() > 50]

    # Nettoyer le texte
    print("Nettoyage du texte...")
    df["resume_propre"] = df["Resume"].apply(nettoyer_texte)
    df["categorie"] = df["Category"].str.strip()

    # Garder seulement les colonnes utiles
    df_clean = df[["categorie", "resume_propre"]].copy()
    df_clean = df_clean.drop_duplicates()
    df_clean = df_clean[df_clean["resume_propre"].str.len() > 30]

    df_clean.to_csv(OUTPUT_FILE, index=False)
    print(f"\n✅ {OUTPUT_FILE} créé : {len(df_clean)} lignes")
    print(f"   Catégories ({df_clean['categorie'].nunique()}) :")
    for cat, count in df_clean["categorie"].value_counts().items():
        print(f"   {cat:30s} → {count} CVs")


if __name__ == "__main__":
    main()
