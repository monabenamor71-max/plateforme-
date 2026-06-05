import pandas as pd
import joblib
import matplotlib.pyplot as plt
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score, accuracy_score
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier

# Charger les données
df = pd.read_csv("dataset_scoring.csv")
X = df[["ville_ok", "age_ok", "exp_ok", "nb_skills", "sexe_ok"]]
y = df["label"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Entraîner les 2 modèles
rf = RandomForestClassifier(n_estimators=100, random_state=42)
gb = GradientBoostingClassifier(n_estimators=100, random_state=42)

rf.fit(X_train, y_train)
gb.fit(X_train, y_train)

# Prédictions
y_pred_rf = rf.predict(X_test)
y_pred_gb = gb.predict(X_test)

# Scores
f1_rf = f1_score(y_test, y_pred_rf)
f1_gb = f1_score(y_test, y_pred_gb)
acc_rf = accuracy_score(y_test, y_pred_rf)
acc_gb = accuracy_score(y_test, y_pred_gb)

# Créer le graphique
fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.suptitle("COMPARAISON DES MODÈLES DE SCORING", fontsize=16, fontweight='bold')

# Graphique 1 : Comparaison F1-Score et Accuracy
modeles = ['Random Forest', 'Gradient Boosting']
f1_scores = [f1_rf, f1_gb]
accuracy = [acc_rf, acc_gb]

x = np.arange(len(modeles))
width = 0.35

axes[0].bar(x - width/2, f1_scores, width, label='F1-Score', color='skyblue')
axes[0].bar(x + width/2, accuracy, width, label='Accuracy', color='lightgreen')
axes[0].set_ylabel('Score')
axes[0].set_title('F1-Score vs Accuracy')
axes[0].set_xticks(x)
axes[0].set_xticklabels(modeles)
axes[0].legend()
axes[0].set_ylim(0, 1)

# Ajouter les valeurs sur les barres
for i, (f1, acc) in enumerate(zip(f1_scores, accuracy)):
    axes[0].text(i - width/2, f1 + 0.02, f'{f1:.3f}', ha='center', fontsize=10)
    axes[0].text(i + width/2, acc + 0.02, f'{acc:.3f}', ha='center', fontsize=10)

# Graphique 2 : Importance des features pour le meilleur modèle
# (Gradient Boosting est généralement meilleur)
importances = gb.feature_importances_
features = ['Ville', 'Âge', 'Expérience', 'Nb Skills', 'Sexe']

axes[1].barh(features, importances, color='orange')
axes[1].set_xlabel('Importance')
axes[1].set_title('Importance des features (Gradient Boosting)')

for i, imp in enumerate(importances):
    axes[1].text(imp + 0.01, i, f'{imp:.3f}', va='center')

plt.tight_layout()
plt.savefig('comparaison_scoring.png', dpi=100, bbox_inches='tight')
print("✅ Graphique sauvegardé : comparaison_scoring.png")
print(f"\n📊 RÉSULTATS :")
print(f"   Random Forest      : F1 = {f1_rf:.4f} | Accuracy = {acc_rf:.4f}")
print(f"   Gradient Boosting  : F1 = {f1_gb:.4f} | Accuracy = {acc_gb:.4f}")
print(f"\n🏆 GAGNANT : {'Gradient Boosting' if f1_gb > f1_rf else 'Random Forest'}")