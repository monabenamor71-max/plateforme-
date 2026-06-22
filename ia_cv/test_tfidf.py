# test_tfidf.py
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer

# Charger les CVs
df = pd.read_csv("resume_clean.csv")
print(f"📁 Nombre de CVs : {len(df)}")
print(f"📊 Catégories : {df['categorie'].value_counts().to_dict()}\n")

# Prendre les 5 premiers CVs pour tester
textes = df["resume_propre"].head(5).tolist()
categories = df["categorie"].head(5).tolist()

print("="*60)
print("🔍 TEXTE ORIGINAL DES 5 PREMIERS CVs :")
print("="*60)
for i, (texte, cat) in enumerate(zip(textes, categories)):
    print(f"\nCV {i+1} ({cat}) :")
    print(f"{texte[:200]}...")  # Affiche les 200 premiers caractères

# Appliquer TF-IDF
vectorizer = TfidfVectorizer(max_features=10, ngram_range=(1, 2))
vectors = vectorizer.fit_transform(textes)

print("\n" + "="*60)
print("📊 RÉSULTATS TF-IDF :")
print("="*60)

# Afficher les mots gardés
print(f"\n🔤 Mots clés gardés ({len(vectorizer.get_feature_names_out())}) :")
print(list(vectorizer.get_feature_names_out()))

# Afficher les vecteurs
print(f"\n📈 Vecteurs TF-IDF (forme : {vectors.shape}) :")
print(vectors.toarray())

# Afficher les poids pour chaque mot
print("\n" + "="*60)
print("📊 POIDS TF-IDF PAR MOT :")
print("="*60)
mots = vectorizer.get_feature_names_out()
matrice = vectors.toarray()

for i, (cat, vecteur) in enumerate(zip(categories, matrice)):
    print(f"\nCV {i+1} ({cat}) :")
    for mot, poids in zip(mots, vecteur):
        if poids > 0:
            print(f"   {mot} : {poids:.4f}")

# Sauvegarder les résultats dans un fichier
with open("resultats_tfidf.txt", "w", encoding="utf-8") as f:
    f.write("="*60 + "\n")
    f.write("RÉSULTATS TF-IDF\n")
    f.write("="*60 + "\n\n")
    f.write(f"Mots clés : {list(vectorizer.get_feature_names_out())}\n\n")
    f.write(f"Matrice TF-IDF :\n{vectors.toarray()}\n\n")
    for i, (cat, vecteur) in enumerate(zip(categories, matrice)):
        f.write(f"CV {i+1} ({cat}) :\n")
        for mot, poids in zip(mots, vecteur):
            if poids > 0:
                f.write(f"   {mot} : {poids:.4f}\n")
        f.write("\n")

print("\n✅ Résultats sauvegardés dans resultats_tfidf.txt")