# evaluate_models.py
# Évalue le modèle best_model.pkl sur le dataset de test
# et affiche les métriques détaillées

import pandas as pd
import joblib
import os
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    accuracy_score
)

INPUT_FILE = "resume_clean.csv"
MODEL_FILE = "best_model.pkl"


def main():
    # Vérifications
    for f in [INPUT_FILE, MODEL_FILE]:
        if not os.path.exists(f):
            print(f"ERREUR : {f} introuvable.")
            return

    print(f"Chargement du modèle : {MODEL_FILE}")
    model = joblib.load(MODEL_FILE)

    print(f"Chargement des données : {INPUT_FILE}")
    df = pd.read_csv(INPUT_FILE)

    X = df["resume_propre"]
    y = df["categorie"]

    _, X_test, _, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print(f"\n{'='*50}")
    print("ÉVALUATION SUR LE JEU DE TEST")
    print(f"{'='*50}")

    y_pred = model.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    f1  = f1_score(y_test, y_pred, average="weighted")

    print(f"Accuracy  : {acc:.4f} ({acc*100:.1f}%)")
    print(f"F1-score  : {f1:.4f} ({f1*100:.1f}%)")
    print(f"\nRapport détaillé :\n")
    print(classification_report(y_test, y_pred))

    print(f"{'='*50}")
    print("MATRICE DE CONFUSION")
    print(f"{'='*50}")
    labels = sorted(y_test.unique())
    cm = confusion_matrix(y_test, y_pred, labels=labels)

    # Afficher proprement
    header = f"{'':25s}" + "".join(f"{l[:8]:>10s}" for l in labels)
    print(header)
    for i, label in enumerate(labels):
        ligne = f"{label[:25]:25s}" + "".join(f"{cm[i][j]:>10d}" for j in range(len(labels)))
        print(ligne)


if __name__ == "__main__":
    main()
