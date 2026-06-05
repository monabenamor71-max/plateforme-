# train_scoring_models.py
# Compare Random Forest vs GradientBoosting pour le scoring des experts
# Sauvegarde le meilleur modèle dans model_scoring.pkl

import pandas as pd
import joblib
import os
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, f1_score

INPUT_CSV   = "dataset_scoring.csv"
OUTPUT_PKL  = "model_scoring.pkl"
FEATURES    = ["ville_ok", "age_ok", "exp_ok", "nb_skills", "sexe_ok"]


def main():
    if not os.path.exists(INPUT_CSV):
        print(f"ERREUR : {INPUT_CSV} introuvable.")
        print("Lancez d'abord : python create_dataset_scoring.py")
        return

    df = pd.read_csv(INPUT_CSV)
    print(f"Dataset chargé : {len(df)} lignes")
    print(f"Acceptés : {df['label'].sum()} | Refusés : {(df['label']==0).sum()}\n")

    if len(df) < 10:
        print("Pas assez de données (minimum 10).")
        print("Ajoutez plus de CVs dans uploads/cv/ et relancez create_dataset_scoring.py")
        return

    X = df[FEATURES]
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    resultats = {}

    # ── Modèle A : Random Forest ──────────────────────────
    print("="*40)
    print("MODÈLE A : RANDOM FOREST")
    rf = RandomForestClassifier(n_estimators=100, random_state=42)
    rf.fit(X_train, y_train)
    y_pred_rf = rf.predict(X_test)
    f1_rf = f1_score(y_test, y_pred_rf, average="weighted")
    resultats["RandomForest"] = (rf, f1_rf)
    print(classification_report(y_test, y_pred_rf))
    print(f"F1 Random Forest : {f1_rf:.4f}")

    # Importance des features
    print("\nImportance des features (Random Forest) :")
    for feat, imp in sorted(zip(FEATURES, rf.feature_importances_), key=lambda x: -x[1]):
        print(f"  {feat:12s} : {imp:.3f}")

    # ── Modèle B : Gradient Boosting ──────────────────────
    print("\n" + "="*40)
    print("MODÈLE B : GRADIENT BOOSTING")
    gb = GradientBoostingClassifier(n_estimators=100, random_state=42)
    gb.fit(X_train, y_train)
    y_pred_gb = gb.predict(X_test)
    f1_gb = f1_score(y_test, y_pred_gb, average="weighted")
    resultats["GradientBoosting"] = (gb, f1_gb)
    print(classification_report(y_test, y_pred_gb))
    print(f"F1 Gradient Boosting : {f1_gb:.4f}")

    # Importance des features
    print("\nImportance des features (Gradient Boosting) :")
    for feat, imp in sorted(zip(FEATURES, gb.feature_importances_), key=lambda x: -x[1]):
        print(f"  {feat:12s} : {imp:.3f}")

    # ── Comparaison finale ────────────────────────────────
    print("\n" + "="*40)
    print("COMPARAISON FINALE :")
    for nom, (_, f1) in sorted(resultats.items(), key=lambda x: x[1][1], reverse=True):
        print(f"  {nom:20s} F1 = {f1:.4f}")

    meilleur_nom = max(resultats, key=lambda k: resultats[k][1])
    meilleur_model, meilleur_f1 = resultats[meilleur_nom]

    print(f"\n🏆 GAGNANT : {meilleur_nom} — F1 = {meilleur_f1:.4f}")
    joblib.dump(meilleur_model, OUTPUT_PKL)
    print(f"✅ Sauvegardé : {OUTPUT_PKL}")


if __name__ == "__main__":
    main()
