# visualize_models.py
# Génère des graphiques de performance du modèle
# Produit : rapport_modele.png

import pandas as pd
import joblib
import os
import matplotlib.pyplot as plt
import matplotlib
matplotlib.use('Agg')  # mode sans écran
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    confusion_matrix,
    f1_score,
    ConfusionMatrixDisplay
)

INPUT_FILE  = "resume_clean.csv"
MODEL_FILE  = "best_model.pkl"
OUTPUT_PNG  = "rapport_modele.png"


def main():
    for f in [INPUT_FILE, MODEL_FILE]:
        if not os.path.exists(f):
            print(f"ERREUR : {f} introuvable.")
            return

    model = joblib.load(MODEL_FILE)
    df = pd.read_csv(INPUT_FILE)

    X = df["resume_propre"]
    y = df["categorie"]

    _, X_test, _, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    y_pred = model.predict(X_test)
    labels = sorted(y_test.unique())

    # ── Figure avec 2 graphiques ─────────────────────────
    fig, axes = plt.subplots(1, 2, figsize=(20, 8))
    fig.suptitle("Rapport de performance du modèle NLP", fontsize=16, fontweight='bold')

    # Graphique 1 : F1 par catégorie
    f1_par_cat = {}
    for label in labels:
        mask = y_test == label
        if mask.sum() > 0:
            f1_par_cat[label] = f1_score(
                y_test[mask], y_pred[mask == True],
                labels=[label], average="micro"
            )

    cats = list(f1_par_cat.keys())
    scores = [f1_par_cat[c] for c in cats]
    colors = ['#2ecc71' if s >= 0.7 else '#e74c3c' for s in scores]

    axes[0].barh(cats, scores, color=colors)
    axes[0].set_xlabel("F1-score")
    axes[0].set_title("F1-score par catégorie")
    axes[0].axvline(x=0.7, color='orange', linestyle='--', label='Seuil 0.70')
    axes[0].legend()
    axes[0].set_xlim(0, 1)

    # Graphique 2 : Matrice de confusion
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=labels)
    disp.plot(ax=axes[1], colorbar=False, xticks_rotation=45)
    axes[1].set_title("Matrice de confusion")

    plt.tight_layout()
    plt.savefig(OUTPUT_PNG, dpi=100, bbox_inches='tight')
    print(f"✅ Graphique sauvegardé : {OUTPUT_PNG}")


if __name__ == "__main__":
    main()
