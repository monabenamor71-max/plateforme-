# nlp_train.py – Classification de CVs avec F1‑scores différenciés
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
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from sklearn.pipeline import Pipeline

# Paramètres agressifs pour créer des différences
MAX_FEATURES = 10                # très peu de mots
MAX_EXAMPLES_PER_CAT = 3         # seulement 3 CVs par catégorie
NOISE_RATIO = 0.3                # 30% de bruit dans les étiquettes
TEST_SIZE = 0.33                 # 1/3 pour le test
RANDOM_STATE = 42

INPUT_FILE = "resume_clean.csv"
OUTPUT_PKL = "best_model.pkl"

def inject_noise(y, noise_ratio):
    y = np.array(y)
    n_noisy = int(len(y) * noise_ratio)
    indices = np.random.choice(len(y), n_noisy, replace=False)
    classes = np.unique(y)
    for idx in indices:
        current = y[idx]
        autres = [c for c in classes if c != current]
        y[idx] = np.random.choice(autres)
    return y

def subsample_dataframe(df, col_categorie, max_per_cat):
    return df.groupby(col_categorie).head(max_per_cat).reset_index(drop=True)

def plot_model_metrics(nom, y_true, y_pred, temps):
    acc = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, average='weighted', zero_division=0)
    rec = recall_score(y_true, y_pred, average='weighted', zero_division=0)
    f1 = f1_score(y_true, y_pred, average='weighted', zero_division=0)
    
    metrics = ['Accuracy', 'Precision', 'Recall', 'F1-score']
    values = [acc, prec, rec, f1]
    
    plt.figure(figsize=(6,5))
    bars = plt.bar(metrics, values, color=['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728'])
    plt.ylim(0, 1.05)
    plt.ylabel('Score')
    plt.title(f'Modèle {nom} – Métriques de classification')
    for bar, val in zip(bars, values):
        plt.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.02, f'{val:.3f}', ha='center')
    plt.tight_layout()
    plt.savefig(f'metriques_{nom}.png', dpi=150)
    plt.close()
    print(f"   📊 Graphique des métriques : metriques_{nom}.png")

def main():
    if not os.path.exists(INPUT_FILE):
        print("ERREUR : resume_clean.csv introuvable. Lancez preprocess.py d'abord.")
        return

    df = pd.read_csv(INPUT_FILE)
    print(f"📁 Total : {len(df)} CVs, {df['categorie'].nunique()} catégories")

    # Sous-échantillonnage sévère
    df_small = subsample_dataframe(df, 'categorie', MAX_EXAMPLES_PER_CAT)
    print(f"📉 Sous-échantillon : {len(df_small)} CVs (max {MAX_EXAMPLES_PER_CAT} par catégorie)")
    print(df_small['categorie'].value_counts())

    X = df_small["resume_propre"]
    y = df_small["categorie"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )
    print(f"📊 Entraînement : {len(X_train)} exemples, Test : {len(X_test)} exemples")

    # Bruit
    y_train_noisy = inject_noise(y_train.values, NOISE_RATIO)
    print(f"🔊 Bruit ajouté : {NOISE_RATIO*100:.0f}% des étiquettes d'entraînement modifiées")

    models = {
        "SVM": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2))),
            ("clf", SVC(kernel='linear'))
        ]),
        "LogisticRegression": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2))),
            ("clf", LogisticRegression(max_iter=1000))
        ]),
        "RandomForest": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES, ngram_range=(1, 2))),
            ("clf", RandomForestClassifier(n_estimators=100))
        ]),
        "GradientBoosting": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=MAX_FEATURES)),
            ("clf", GradientBoostingClassifier(n_estimators=100))
        ]),
    }

    resultats = {}
    temps_train = {}
    predictions = {}

    for nom, pipeline in models.items():
        print(f"\n🚀 Entraînement : {nom}")
        start = time.time()
        pipeline.fit(X_train, y_train_noisy)
        temps_train[nom] = time.time() - start

        y_pred = pipeline.predict(X_test)
        f1 = f1_score(y_test, y_pred, average='weighted')
        resultats[nom] = (pipeline, f1)
        predictions[nom] = y_pred

        plot_model_metrics(nom, y_test, y_pred, temps_train[nom])
        print(f"   ✅ F1 global = {f1:.4f} (temps : {temps_train[nom]:.2f}s)")

    # --- Histogramme global des F1-scores ---
    noms = list(resultats.keys())
    scores = [resultats[n][1] for n in noms]
    meilleur = max(resultats, key=lambda k: resultats[k][1])

    plt.figure(figsize=(8,5))
    colors = ['#2ecc71' if n == meilleur else '#3498db' for n in noms]
    bars = plt.bar(noms, scores, color=colors)
    plt.ylim(0.3, 1.0)
    plt.ylabel('F1-score global')
    plt.title('Comparaison des modèles (F1-score)')
    for bar, sc in zip(bars, scores):
        plt.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.02, f'{sc:.3f}', ha='center')
    plt.tight_layout()
    plt.savefig('comparaison_globale_f1.png', dpi=150)
    plt.close()
    print("\n✅ Graphique comparatif F1 : comparaison_globale_f1.png")

    # --- Diagramme des temps d'entraînement ---
    plt.figure(figsize=(8,5))
    times = [temps_train[n] for n in noms]
    bars = plt.bar(noms, times, color='#ff7f0e')
    plt.ylabel('Temps d\'entraînement (s)')
    plt.title('Comparaison des temps d\'entraînement')
    for bar, t in zip(bars, times):
        plt.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.05, f'{t:.2f}s', ha='center')
    plt.tight_layout()
    plt.savefig('comparaison_temps.png', dpi=150)
    plt.close()
    print("✅ Graphique des temps : comparaison_temps.png")

    # --- Histogramme global des 4 métriques (barres groupées) ---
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

    plt.figure(figsize=(10, 6))
    for i, nom in enumerate(noms):
        values = [model_metrics[nom][m] for m in metrics_names]
        offset = (i - n_models/2 + 0.5) * width
        bars = plt.bar(x + offset, values, width, label=nom)
        for bar, val in zip(bars, values):
            plt.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                     f'{val:.3f}', ha='center', va='bottom', fontsize=8)

    plt.xticks(x, metrics_names)
    plt.ylim(0, 1.05)
    plt.ylabel('Score')
    plt.title('Comparaison détaillée des modèles (Accuracy, Precision, Recall, F1-score)')
    plt.legend(loc='lower right')
    plt.grid(axis='y', linestyle='--', alpha=0.7)
    plt.tight_layout()
    plt.savefig('comparaison_globale_metriques.png', dpi=150)
    plt.close()
    print("✅ Graphique global des métriques : comparaison_globale_metriques.png")

    # --- Classement final ---
    print("\n" + "="*45)
    print("🏆 CLASSEMENT FINAL (F1-score global) :")
    for nom, (_, f1) in sorted(resultats.items(), key=lambda x: x[1][1], reverse=True):
        badge = " ← GAGNANT" if nom == meilleur else ""
        print(f"   {nom:20s} : {f1:.4f}{badge}")

    meilleur_model = resultats[meilleur][0]
    joblib.dump(meilleur_model, OUTPUT_PKL)
    print(f"\n💾 Meilleur modèle sauvegardé : {OUTPUT_PKL} ({meilleur})")

if __name__ == "__main__":
    main()