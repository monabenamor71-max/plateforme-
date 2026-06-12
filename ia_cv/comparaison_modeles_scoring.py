# comparaison_modeles_scoring.py
import matplotlib.pyplot as plt
import numpy as np

# Données des 4 modèles
modeles = ['SVM', 'Logistic\nRegression', 'Random\nForest', 'Gradient\nBoosting']
f1_scores = [0.23, 0.30, 0.35, 0.93]
colors = ['#e74c3c', '#e67e22', '#f39c12', '#2ecc71']

plt.figure(figsize=(10, 6))
bars = plt.bar(modeles, f1_scores, color=colors, edgecolor='black', linewidth=1.5)
plt.ylim(0, 1.0)
plt.ylabel('F1-score', fontsize=14)
plt.title('Comparaison des modèles pour le scoring des CVs', fontsize=16, fontweight='bold')
plt.grid(axis='y', linestyle='--', alpha=0.5)

for bar, val in zip(bars, f1_scores):
    plt.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.02,
             f'{val:.2f}', ha='center', va='bottom', fontsize=12, fontweight='bold')

plt.tight_layout()
plt.savefig('comparaison_modeles_scoring.png', dpi=300, bbox_inches='tight')
plt.show()
print("✅ Diagramme sauvegardé : comparaison_modeles_scoring.png")