# nlp_train.py
# Entraîne 4 modèles NLP pour classifier les CVs par catégorie
# Modèles : SVM, LogisticRegression, GradientBoosting, RandomForest
# Sauvegarde le meilleur dans best_model.pkl

import pandas as pd
import joblib
import os
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, f1_score
from sklearn.pipeline import Pipeline

INPUT_FILE  = "resume_clean.csv"
OUTPUT_PKL  = "best_model.pkl"


def main():
    if not os.path.exists(INPUT_FILE):
        print(f"ERREUR : {INPUT_FILE} introuvable. Lancez preprocess.py d'abord.")
        return

    print(f"Chargement de {INPUT_FILE}...")
    df = pd.read_csv(INPUT_FILE)
    print(f"  → {len(df)} CVs, {df['categorie'].nunique()} catégories")

    X = df["resume_propre"]
    y = df["categorie"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # ── Définition des 4 modèles ──────────────────────────────────
    models = {
        "SVM": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=5000, ngram_range=(1, 2))),
            ("clf", SVC(kernel='linear', probability=True))
        ]),
        "LogisticRegression": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=5000, ngram_range=(1, 2))),
            ("clf", LogisticRegression(max_iter=1000))
        ]),
        "GradientBoosting": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=3000)),
            ("clf", GradientBoostingClassifier(n_estimators=100))
        ]),
        "RandomForest": Pipeline([                              # ← ajouté
            ("tfidf", TfidfVectorizer(max_features=5000, ngram_range=(1, 2))),
            ("clf", RandomForestClassifier(n_estimators=100))
        ]),
    }

    # ── Entraînement et évaluation ────────────────────────────────
    resultats = {}

    for nom, pipeline in models.items():
        print(f"\n{'='*45}")
        print(f"Entraînement : {nom}")
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)
        f1 = f1_score(y_test, y_pred, average="weighted")
        resultats[nom] = (pipeline, f1)
        print(f"F1-score : {f1:.4f}")
        print(classification_report(y_test, y_pred))

    # ── Choisir le meilleur ───────────────────────────────────────
    meilleur_nom = max(resultats, key=lambda k: resultats[k][1])
    meilleur_model = resultats[meilleur_nom][0]
    meilleur_f1 = resultats[meilleur_nom][1]

    print(f"\n{'='*45}")
    print("CLASSEMENT FINAL :")
    for nom, (_, f1) in sorted(resultats.items(), key=lambda x: x[1][1], reverse=True):
        badge = " ← GAGNANT" if nom == meilleur_nom else ""
        print(f"  {nom:25s}  F1 = {f1:.4f}{badge}")

    print(f"\n✅ Sauvegarde de {meilleur_nom} → {OUTPUT_PKL}")
    joblib.dump(meilleur_model, OUTPUT_PKL)


if __name__ == "__main__":
    main()
