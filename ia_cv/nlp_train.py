# nlp_train.py – Classification de CVs avec entraînement complet et réaliste
import pandas as pd
import joblib
import os
import matplotlib.pyplot as plt
import numpy as np
import time
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report
from sklearn.pipeline import Pipeline

# ============================================
# PARAMÈTRES CORRIGÉS (entraînement réel)
# ============================================
MAX_FEATURES = 2000              # Nombre de mots à garder (2000 suffit)
MAX_EXAMPLES_PER_CAT = None      # None = utiliser TOUS les CVs (pas de sous-échantillonnage)
NOISE_RATIO = 0.0                # 0% = pas de bruit dans les étiquettes
TEST_SIZE = 0.2                  # 20% pour le test (standard)
RANDOM_STATE = 42                # Fixer pour reproductibilité

INPUT_FILE = "resume_clean.csv"
OUTPUT_PKL = "best_model.pkl"


def subsample_dataframe(df, col_categorie, max_per_cat):
    """Sous-échantillonne si max_per_cat est défini, sinon retourne df complet"""
    if max_per_cat is None or max_per_cat <= 0:
        return df
    return df.groupby(col_categorie).head(max_per_cat).reset_index(drop=True)


def inject_noise(y, noise_ratio):
    """Injecte du bruit dans les étiquettes (utilisé uniquement si noise_ratio > 0)"""
    if noise_ratio <= 0:
        return y
    y = np.array(y)
    n_noisy = int(len(y) * noise_ratio)
    indices = np.random.choice(len(y), n_noisy, replace=False)
    classes = np.unique(y)
    for idx in indices:
        current = y[idx]
        autres = [c for c in classes if c != current]
        y[idx] = np.random.choice(autres)
    return y


def plot_model_metrics(nom, y_true, y_pred, temps):
    """Génère un graphique des métriques pour un modèle"""
    acc = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, average='weighted', zero_division=0)
    rec = recall_score(y_true, y_pred, average='weighted', zero_division=0)
    f1 = f1_score(y_true, y_pred, average='weighted', zero_division=0)
    
    metrics = ['Accuracy', 'Precision', 'Recall', 'F1-score']
    values = [acc, prec, rec, f1]
    colors = ['#3498db', '#e67e22', '#2ecc71', '#e74c3c']
    
    plt.figure(figsize=(7, 5))
    bars = plt.bar(metrics, values, color=colors, edgecolor='black', linewidth=1)
    plt.ylim(0, 1.05)
    plt.ylabel('Score', fontsize=12)
    plt.title(f'Modèle {nom} – Métriques de classification', fontsize=14, fontweight='bold')
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    
    for bar, val in zip(bars, values):
        plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.02,
                 f'{val:.3f}', ha='center', va='bottom', fontsize=11, fontweight='bold')
    
    plt.tight_layout()
    plt.savefig(f'metriques_{nom}.png', dpi=200, bbox_inches='tight')
    plt.close()
    print(f"   📊 Graphique : metriques_{nom}.png")


def main():
    # Vérification du fichier d'entrée
    if not os.path.exists(INPUT_FILE):
        print(f"❌ ERREUR : {INPUT_FILE} introuvable. Lancez preprocess.py d'abord.")
        return

    # Chargement des données
    df = pd.read_csv(INPUT_FILE)
    print(f"📁 Total : {len(df)} CVs, {df['categorie'].nunique()} catégories")
    print(f"   Catégories : {dict(df['categorie'].value_counts())}")

    # Sous-échantillonnage (ou pas)
    df_small = subsample_dataframe(df, 'categorie', MAX_EXAMPLES_PER_CAT)
    
    if MAX_EXAMPLES_PER_CAT is not None:
        print(f"📉 Sous-échantillon : {len(df_small)} CVs (max {MAX_EXAMPLES_PER_CAT} par catégorie)")
    else:
        print(f"📊 Dataset complet : {len(df_small)} CVs utilisés")
    
    print(df_small['categorie'].value_counts())

    # Préparation des données
    X = df_small["resume_propre"]
    y = df_small["categorie"]

    # Division train/test
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )
    print(f"📊 Entraînement : {len(X_train)} exemples, Test : {len(X_test)} exemples")

    # Injection de bruit (si demandé)
    if NOISE_RATIO > 0:
        y_train_noisy = inject_noise(y_train.values, NOISE_RATIO)
        print(f"🔊 Bruit ajouté : {NOISE_RATIO*100:.0f}% des étiquettes d'entraînement modifiées")
    else:
        y_train_noisy = y_train.values
        print(f"✅ Pas de bruit ajouté")

    # ============================================
    # DÉFINITION DES MODÈLES
    # ============================================
    models = {
        "SVM": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2), stop_words='english')),
            ("clf", SVC(kernel='linear', random_state=RANDOM_STATE))
        ]),
        "LogisticRegression": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2), stop_words='english')),
            ("clf", LogisticRegression(max_iter=1000, random_state=RANDOM_STATE))
        ]),
        "RandomForest": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2), stop_words='english')),
            ("clf", RandomForestClassifier(n_estimators=100, random_state=RANDOM_STATE))
        ]),
        "GradientBoosting": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2), stop_words='english')),
            ("clf", GradientBoostingClassifier(n_estimators=100, random_state=RANDOM_STATE))
        ]),
    }

    # ============================================
    # ENTRAÎNEMENT ET ÉVALUATION
    # ============================================
    resultats = {}
    temps_train = {}
    predictions = {}

    print("\n" + "="*50)
    print("ENTRAÎNEMENT DES MODÈLES")
    print("="*50)

    for nom, pipeline in models.items():
        print(f"\n🚀 Entraînement : {nom}")
        start = time.time()
        pipeline.fit(X_train, y_train_noisy)
        temps_train[nom] = time.time() - start

        y_pred = pipeline.predict(X_test)
        f1 = f1_score(y_test, y_pred, average='weighted')
        acc = accuracy_score(y_test, y_pred)
        
        resultats[nom] = (pipeline, f1)
        predictions[nom] = y_pred

        print(f"   ✅ Accuracy = {acc:.4f} | F1 = {f1:.4f} | Temps = {temps_train[nom]:.2f}s")
        
        # Générer le graphique des métriques
        plot_model_metrics(nom, y_test, y_pred, temps_train[nom])

    # ============================================
    # GRAPHIQUE COMPARATIF DES F1-SCORES
    # ============================================
    noms = list(resultats.keys())
    scores = [resultats[n][1] for n in noms]
    meilleur = max(resultats, key=lambda k: resultats[k][1])

    plt.figure(figsize=(10, 6))
    colors = ['#2ecc71' if n == meilleur else '#3498db' for n in noms]
    bars = plt.bar(noms, scores, color=colors, edgecolor='black', linewidth=1.5)
    plt.ylim(0, 1.05)
    plt.ylabel('F1-score global', fontsize=12)
    plt.title('Comparaison des modèles (F1-score)', fontsize=14, fontweight='bold')
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    
    for bar, sc in zip(bars, scores):
        plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.02,
                 f'{sc:.3f}', ha='center', va='bottom', fontsize=11, fontweight='bold')
    
    plt.tight_layout()
    plt.savefig('comparaison_globale_f1.png', dpi=200, bbox_inches='tight')
    plt.close()
    print("\n✅ Graphique comparatif F1 : comparaison_globale_f1.png")

    # ============================================
    # GRAPHIQUE DES TEMPS D'ENTRAÎNEMENT
    # ============================================
    plt.figure(figsize=(10, 6))
    times = [temps_train[n] for n in noms]
    bars = plt.bar(noms, times, color='#ff7f0e', edgecolor='black', linewidth=1.5)
    plt.ylabel('Temps d\'entraînement (secondes)', fontsize=12)
    plt.title('Comparaison des temps d\'entraînement', fontsize=14, fontweight='bold')
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    
    for bar, t in zip(bars, times):
        plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.05,
                 f'{t:.2f}s', ha='center', va='bottom', fontsize=11)
    
    plt.tight_layout()
    plt.savefig('comparaison_temps.png', dpi=200, bbox_inches='tight')
    plt.close()
    print("✅ Graphique des temps : comparaison_temps.png")

    # ============================================
    # GRAPHIQUE GLOBAL (4 métriques groupées)
    # ============================================
    model_metrics = {}
    for nom in noms:
        y_pred = predictions[nom]
        model_metrics[nom] = {
            'Accuracy': accuracy_score(y_test, y_pred),
            'Precision': precision_score(y_test, y_pred, average='weighted', zero_division=0),
            'Recall': recall_score(y_test, y_pred, average='weighted', zero_division=0),
            'F1-score': f1_score(y_test, y_pred, average='weighted', zero_division=0)
        }

    metrics_names = ['Accuracy', 'Precision', 'Recall', 'F1-score']
    n_models = len(noms)
    n_metrics = len(metrics_names)
    x = np.arange(n_metrics)
    width = 0.2

    plt.figure(figsize=(12, 7))
    for i, nom in enumerate(noms):
        values = [model_metrics[nom][m] for m in metrics_names]
        offset = (i - n_models/2 + 0.5) * width
        bars = plt.bar(x + offset, values, width, label=nom, edgecolor='black', linewidth=1)
        
        for bar, val in zip(bars, values):
            plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.01,
                     f'{val:.3f}', ha='center', va='bottom', fontsize=9)

    plt.xticks(x, metrics_names, fontsize=12)
    plt.ylim(0, 1.05)
    plt.ylabel('Score', fontsize=12)
    plt.title('Comparaison détaillée des modèles', fontsize=14, fontweight='bold')
    plt.legend(loc='lower right', fontsize=11)
    plt.grid(axis='y', linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig('comparaison_globale_metriques.png', dpi=200, bbox_inches='tight')
    plt.close()
    print("✅ Graphique global des métriques : comparaison_globale_metriques.png")

    # ============================================
    # CLASSEMENT FINAL
    # ============================================
    print("\n" + "="*50)
    print("🏆 CLASSEMENT FINAL (F1-score global) :")
    print("="*50)
    
    for nom, (_, f1) in sorted(resultats.items(), key=lambda x: x[1][1], reverse=True):
        badge = " 🏆 GAGNANT" if nom == meilleur else ""
        print(f"   {nom:20s} : {f1:.4f}{badge}")

    # ============================================
    # SAUVEGARDE DU MEILLEUR MODÈLE
    # ============================================
    meilleur_model = resultats[meilleur][0]
    joblib.dump(meilleur_model, OUTPUT_PKL)
    print(f"\n💾 Meilleur modèle sauvegardé : {OUTPUT_PKL} ({meilleur})")
    
    # ============================================
    # RAPPORT DÉTAILLÉ SUR LE TEST
    # ============================================
    print("\n" + "="*50)
    print("📋 RAPPORT DÉTAILLÉ - MEILLEUR MODÈLE")
    print("="*50)
    
    y_pred_best = predictions[meilleur]
    print(f"\nClassification report pour {meilleur} :")
    print(classification_report(y_test, y_pred_best))
    
    # Sauvegarde du rapport
    with open("classification_report.txt", "w", encoding="utf-8") as f:
        f.write(f"Rapport de classification - {meilleur}\n")
        f.write("="*50 + "\n\n")
        f.write(classification_report(y_test, y_pred_best))
    
    print("\n✅ Rapport sauvegardé : classification_report.txt")


if __name__ == "__main__":
    main()