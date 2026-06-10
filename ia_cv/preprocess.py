# preprocess.py – Version corrigée sans duplication de texte

import pandas as pd
import re
import os

INPUT_FILE  = "UpdatedResumeDataSet.csv"
OUTPUT_FILE = "resume_clean.csv"

# Mots interdits par catégorie (anti-leakage)
MOTS_INTERDITS = {
    "engineering":  ["engineering", "ingenieur", "mecanique", "electrique", "civil", "industriel"],
    "education":    ["education", "enseignant", "professeur", "universite", "lycee", "ecole"],
    "sales":        ["sales", "vente", "commercial", "prospection", "negociation"],
    "hr":           ["hr", "ressources humaines", "recrutement", "rh", "paie"],
    "marketing":    ["marketing", "seo", "branding", "publicite", "campagne"],
    "healthcare":   ["healthcare", "sante", "medical", "clinique", "hopital", "patient"],
    "finance":      ["finance", "comptabilite", "audit", "tresorerie", "budget"],
    "it":           ["information technology", "informatique", "logiciel", "programmation"],
}

def nettoyer_texte(texte: str) -> str:
    if not isinstance(texte, str):
        return ""
    texte = re.sub(r'http\S+|www\.\S+', ' ', texte)       # URLs
    texte = re.sub(r'\S+@\S+', ' ', texte)                 # Emails
    texte = re.sub(r'\+?\d[\d\s\-]{8,}', ' ', texte)       # Téléphones
    texte = re.sub(r'[^a-zA-Z0-9\s]', ' ', texte)          # Ponctuation
    texte = re.sub(r'\s+', ' ', texte).strip()
    return texte.lower()

def supprimer_doublons_phrases(texte: str) -> str:
    """Supprime les phrases/groupes de mots dupliqués."""
    mots = texte.split()
    # Supprimer les doublons consécutifs de séquences de 5 mots
    if len(mots) < 10:
        return texte
    taille = 5
    resultat = mots[:taille]
    i = taille
    while i < len(mots):
        seq = mots[i:i+taille]
        if seq != resultat[-taille:]:
            resultat.extend(seq)
        i += taille
    # Supprimer aussi les mots simples dupliqués consécutifs
    final = [resultat[0]]
    for mot in resultat[1:]:
        if mot != final[-1]:
            final.append(mot)
    return ' '.join(final)

def supprimer_mots_cles(texte: str, categorie: str) -> str:
    """Retire les mots-clés de la catégorie pour éviter le leakage."""
    mots = MOTS_INTERDITS.get(categorie, [])
    for mot in mots:
        texte = re.sub(rf'\b{re.escape(mot)}\b', ' ', texte, flags=re.IGNORECASE)
    return re.sub(r'\s+', ' ', texte).strip()

def main():
    if not os.path.exists(INPUT_FILE):
        print(f"❌ ERREUR : {INPUT_FILE} introuvable.")
        return

    df = pd.read_csv(INPUT_FILE)
    print(f"📄 Chargé : {len(df)} lignes")

    if "Resume_str" in df.columns:
        df.rename(columns={"Resume_str": "Resume"}, inplace=True)

    df = df.dropna(subset=["Category", "Resume"])
    df["categorie"] = df["Category"].str.strip().str.lower()

    # Étape 1 : nettoyage de base
    df["resume_propre"] = df["Resume"].apply(nettoyer_texte)

    # Étape 2 : suppression des duplications
    df["resume_propre"] = df["resume_propre"].apply(supprimer_doublons_phrases)

    # Étape 3 : suppression mots-clés catégorie
    df["resume_propre"] = df.apply(
        lambda r: supprimer_mots_cles(r["resume_propre"], r["categorie"]), axis=1
    )

    # Étape 4 : filtrer les CVs trop courts
    df["nb_mots"] = df["resume_propre"].str.split().str.len()
    avant = len(df)
    df = df[df["nb_mots"] >= 30]
    print(f"⚠ {avant - len(df)} CVs trop courts supprimés")
    df = df.drop(columns=["nb_mots"])

    # Vérification longueur moyenne
    longueurs = df["resume_propre"].str.split().str.len()
    print(f"✅ Longueur moy : {longueurs.mean():.0f} mots | min : {longueurs.min()} | max : {longueurs.max()}")

    print(f"\n📊 Distribution catégories :")
    print(df["categorie"].value_counts().to_string())

    df[["categorie", "resume_propre"]].to_csv(OUTPUT_FILE, index=False)
    print(f"\n✅ {OUTPUT_FILE} généré : {len(df)} lignes")

if __name__ == "__main__":
    main()