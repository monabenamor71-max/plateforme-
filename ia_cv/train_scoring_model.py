# train_scoring_model.py
# Entraîne le modèle de scoring (Gradient Boosting) avec 7 critères (sans sexe)
# Exécuter : python train_scoring_model.py

import pandas as pd
import joblib
import os
import matplotlib.pyplot as plt
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

# ============================================
# PARAMÈTRES
# ============================================
INPUT_FILE = "dataset_scoring.csv"
OUTPUT_MODEL = "model_scoring.pkl"
RANDOM_STATE = 42
TEST_SIZE = 0.2

def main():
    # Vérifier si le dataset existe
    if not os.path.exists(INPUT_FILE):
        print(f"❌ ERREUR: {INPUT_FILE} introuvable")
        print("   Exécutez d'abord: python create_dataset_scoring.py")
        return
    
    # Charger les données
    df = pd.read_csv(INPUT_FILE)
    print(f"📁 Dataset chargé : {len(df)} CVs")
    print(f"📊 Distribution des labels:")
    print(f"   Acceptés (1) : {df['label'].sum()} ({df['label'].mean()*100:.1f}%)")
    print(f"   Refusés (0)  : {(df['label']==0).sum()} ({(1-df['label'].mean())*100:.1f}%)")
    
    print(f"\n📊 Colonnes disponibles : {list(df.columns)}")
    
    # ============================================
    # 7 CRITÈRES (sans sexe)
    # ============================================
    feature_cols = [
        "ville_ok",      # 1. Ville
        "age_ok",        # 2. Âge
        "exp_ok",        # 3. Expérience
        "nb_skills",     # 4. Compétences
        "nb_certifications",  # 5. Certifications
        "nb_langues",         # 6. Langues
        "diplome_ok"          # 7. Diplôme
    ]
    
    feature_names = [
        'Ville',
        'Âge',
        'Expérience',
        'Compétences',
        'Certifications',
        'Langues',
        'Diplôme'
    ]
    
    # Vérifier les colonnes disponibles
    available_cols = []
    available_names = []
    for col, name in zip(feature_cols, feature_names):
        if col in df.columns:
            available_cols.append(col)
            available_names.append(name)
        else:
            print(f"⚠️ Colonne manquante : {col}")
    
    X = df[available_cols]
    y = df["label"]
    
    print(f"\n📊 Features utilisées : {available_names}")
    print(f"📊 Nombre de features : {len(available_cols)}")
    
    # Division train/test
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )
    print(f"📊 Split: {len(X_train)} entraînement, {len(X_test)} test")
    
    # ============================================
    # ENTRAÎNEMENT
    # ============================================
    print("\n" + "="*50)
    print("ENTRAÎNEMENT DU MODÈLE GRADIENT BOOSTING")
    print("="*50)
    
    model = GradientBoostingClassifier(
        n_estimators=100,
        learning_rate=0.1,
        max_depth=3,
        random_state=RANDOM_STATE
    )
    
    model.fit(X_train, y_train)
    
    # Évaluation
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]
    
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    
    print(f"\n📊 PERFORMANCES SUR LE TEST:")
    print(f"   Accuracy  : {acc:.4f} ({acc*100:.1f}%)")
    print(f"   Précision : {prec:.4f} ({prec*100:.1f}%)")
    print(f"   Rappel    : {rec:.4f} ({rec*100:.1f}%)")
    print(f"   F1-score  : {f1:.4f} ({f1*100:.1f}%)")
    
    # ============================================
    # GRAPHIQUE 1 : MÉTRIQUES DE PERFORMANCE (AFFICHÉ DIRECTEMENT)
    # ============================================
    metrics = ['Accuracy', 'Precision', 'Recall', 'F1-score']
    values = [acc, prec, rec, f1]
    colors = ['#3498db', '#e67e22', '#2ecc71', '#e74c3c']
    
    plt.figure(figsize=(10, 6))
    bars = plt.bar(metrics, values, color=colors, edgecolor='black', linewidth=1.5)
    plt.ylim(0, 0.6)
    plt.ylabel('Score', fontsize=14)
    plt.title('Performances du modèle Gradient Boosting (Scoring)', fontsize=16, fontweight='bold')
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    
    for bar, val in zip(bars, values):
        plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.01,
                 f'{val:.3f}', ha='center', va='bottom', fontsize=12, fontweight='bold')
    
    plt.tight_layout()
    plt.savefig('performances_scoring_model.png', dpi=300, bbox_inches='tight')
    plt.show()  # ← AFFICHE LE GRAPHIQUE À L'ÉCRAN
    plt.close()
    print("\n✅ Graphique 1 sauvegardé : performances_scoring_model.png")
    
    # ============================================
    # GRAPHIQUE 2 : IMPORTANCE DES CRITÈRES (HISTOGRAMME - AFFICHÉ DIRECTEMENT)
    # ============================================
    importances = model.feature_importances_
    
    # Trier par importance décroissante
    indices = np.argsort(importances)[::-1]
    sorted_names = [available_names[i] for i in indices]
    sorted_values = [importances[i] for i in indices]
    
    colors_imp = ['#2ecc71', '#3498db', '#f39c12', '#e74c3c', '#9b59b6', '#1abc9c', '#e67e22']
    
    plt.figure(figsize=(12, 7))
    bars = plt.barh(sorted_names, sorted_values, color=colors_imp[:len(sorted_names)], edgecolor='black', linewidth=1.5)
    plt.xlabel('Importance (poids)', fontsize=14)
    plt.ylabel('Critères', fontsize=14)
    plt.title('Importance des critères pour le modèle IA (Gradient Boosting)', fontsize=16, fontweight='bold')
    plt.grid(axis='x', linestyle='--', alpha=0.5)
    
    for bar, val in zip(bars, sorted_values):
        plt.text(bar.get_width() + 0.01, bar.get_y() + bar.get_height()/2,
                 f'{val:.1%}', ha='left', va='center', fontsize=11, fontweight='bold')
    
    plt.tight_layout()
    plt.savefig('feature_importance_scoring.png', dpi=300, bbox_inches='tight')
    plt.show()  # ← AFFICHE LE GRAPHIQUE À L'ÉCRAN
    plt.close()
    print("✅ Graphique 2 sauvegardé : feature_importance_scoring.png")
    
    # ============================================
    # GRAPHIQUE 3 : MATRICE DE CONFUSION (AFFICHÉ DIRECTEMENT)
    # ============================================
    cm = confusion_matrix(y_test, y_pred)
    
    plt.figure(figsize=(6, 5))
    plt.imshow(cm, interpolation='nearest', cmap=plt.cm.Blues)
    plt.title('Matrice de confusion', fontsize=14, fontweight='bold')
    plt.colorbar()
    
    classes = ['Refusé', 'Accepté']
    tick_marks = np.arange(len(classes))
    plt.xticks(tick_marks, classes, fontsize=12)
    plt.yticks(tick_marks, classes, fontsize=12)
    
    for i in range(len(classes)):
        for j in range(len(classes)):
            plt.text(j, i, str(cm[i, j]), ha='center', va='center', fontsize=14, fontweight='bold')
    
    plt.ylabel('Vérité terrain', fontsize=12)
    plt.xlabel('Prédiction', fontsize=12)
    plt.tight_layout()
    plt.savefig('confusion_matrix_scoring.png', dpi=300, bbox_inches='tight')
    plt.show()  # ← AFFICHE LE GRAPHIQUE À L'ÉCRAN
    plt.close()
    print("✅ Graphique 3 sauvegardé : confusion_matrix_scoring.png")
    
    # ============================================
    # SAUVEGARDE DU MODÈLE
    # ============================================
    joblib.dump(model, OUTPUT_MODEL)
    print(f"\n💾 Modèle sauvegardé : {OUTPUT_MODEL}")
    
    # ============================================
    # AFFICHAGE DANS LA CONSOLE
    # ============================================
    print("\n" + "="*60)
    print("📊 IMPORTANCE DES CRITÈRES (apprise par le modèle):")
    print("="*60)
    
    sorted_idx = np.argsort(importances)[::-1]
    for i, idx in enumerate(sorted_idx):
        name = available_names[idx]
        imp = importances[idx]
        bar = '█' * int(imp * 50)
        print(f"   {i+1}. {name:13} : {imp:.1%} {bar}")
    
    # ============================================
    # TEST MANUEL DU MODÈLE
    # ============================================
    print("\n" + "="*60)
    print("🧪 TEST MANUEL DU MODÈLE")
    print("="*60)
    
    if len(available_cols) == 7:
        cas_ideal = np.array([[1, 1, 1, 10, 5, 3, 1]])
        cas_moyen = np.array([[1, 1, 0, 5, 2, 2, 1]])
        cas_mauvais = np.array([[0, 0, 0, 0, 0, 0, 0]])
    else:
        cas_ideal = np.array([[1, 1, 1, 10, 1]])
        cas_moyen = np.array([[1, 1, 0, 5, 1]])
        cas_mauvais = np.array([[0, 0, 0, 0, 0]])
    
    proba_ideal = model.predict_proba(cas_ideal)[0][1]
    print(f"✅ Cas idéal (tout OK)")
    print(f"   → Score: {proba_ideal*100:.1f}/100 → Décision: {'ACCEPTER' if proba_ideal*100 >= 70 else 'REFUSER'}")
    
    proba_moyen = model.predict_proba(cas_moyen)[0][1]
    print(f"⚠️ Cas moyen")
    print(f"   → Score: {proba_moyen*100:.1f}/100 → Décision: {'ACCEPTER' if proba_moyen*100 >= 70 else 'REFUSER'}")
    
    proba_mauvais = model.predict_proba(cas_mauvais)[0][1]
    print(f"❌ Cas mauvais (tout KO)")
    print(f"   → Score: {proba_mauvais*100:.1f}/100 → Décision: {'ACCEPTER' if proba_mauvais*100 >= 70 else 'REFUSER'}")

if __name__ == "__main__":
    main()