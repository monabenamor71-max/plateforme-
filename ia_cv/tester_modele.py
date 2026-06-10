import joblib

# Charger le meilleur modèle
modele = joblib.load("best_model.pkl")

# Exemple de nouveau CV (texte brut)
nouveau_cv = "Expert en marketing digital avec 8 ans d'expérience en SEO et Google Ads"

# Prédire la catégorie
categorie = modele.predict([nouveau_cv])[0]
print(f"Catégorie prédite : {categorie}")

# Afficher les probabilités pour chaque catégorie
probas = modele.predict_proba([nouveau_cv])[0]
print("\nProbabilités par catégorie :")
for classe, proba in zip(modele.classes_, probas):
    print(f"  {classe}: {proba:.4f}")