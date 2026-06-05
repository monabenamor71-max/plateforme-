import pandas as pd
import joblib
import matplotlib.pyplot as plt
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.pipeline import Pipeline

# Charger les données
df = pd.read_csv("resume_clean.csv")
X = df["resume_propre"]
y = df["categorie"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

# Définition des modèles
models = {
    "SVM": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000)),
        ("clf", SVC(kernel='linear'))
    ]),
    "Logistic Regression": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000)),
        ("clf", LogisticRegression(max_iter=1000))
    ]),
    "Gradient Boosting": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=3000)),
        ("clf", GradientBoostingClassifier(n_estimators=100))
    ]),
    "Random Forest": Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000)),
        ("clf", RandomForestClassifier(n_estimators=100))
    ])
}

# Entraîner et évaluer
results = {}
for name, model in models.items():
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    f1 = f1_score(y_test, y_pred, average='weighted')
    results[name] = f1
    print(f"{name}: F1 = {f1:.4f}")

# Créer le graphique
fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.suptitle("COMPARAISON DES 4 MODÈLES NLP", fontsize=16, fontweight='bold')

# Graphique 1 : Barres comparatives
model_names = list(results.keys())
f1_values = list(results.values())
colors = ['#2ecc71' if v == max(f1_values) else '#e74c3c' if v == min(f1_values) else '#3498db' for v in f1_values]

axes[0].barh(model_names, f1_values, color=colors)
axes[0].set_xlabel('F1-Score')
axes[0].set_title('F1-Score par modèle')
axes[0].set_xlim(0, 1)

# Ajouter les valeurs
for i, (name, f1) in enumerate(results.items()):
    axes[0].text(f1 + 0.01, i, f'{f1:.4f}', va='center')

# Graphique 2 : Diagramme radar
categories = list(results.keys())
values = list(results.values())
values += values[:1]  # Fermer le radar
angles = np.linspace(0, 2 * np.pi, len(categories), endpoint=False).tolist()
angles += angles[:1]

ax = plt.subplot(122, projection='polar')
ax.plot(angles, values, 'o-', linewidth=2, color='purple')
ax.fill(angles, values, alpha=0.25, color='purple')
ax.set_xticks(angles[:-1])
ax.set_xticklabels(categories, size=8)
ax.set_ylim(0, 1)
ax.set_title('Comparaison Radar (F1-Score)')

plt.tight_layout()
plt.savefig('comparaison_nlp_complete.png', dpi=100, bbox_inches='tight')
print("\n✅ Graphique sauvegardé : comparaison_nlp_complete.png")
print(f"\n🏆 CLASSEMENT :")
for name, f1 in sorted(results.items(), key=lambda x: x[1], reverse=True):
    print(f"   {name:25s} : F1 = {f1:.4f}")