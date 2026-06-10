import matplotlib.pyplot as plt
import numpy as np

# Données (issues de votre exécution)
modeles = ['Random Forest', 'Gradient Boosting']
precision = [0.23, 0.30]
rappel = [0.23, 0.27]
f1 = [0.300, 0.370]

# Position des groupes
x = np.arange(len(modeles))
largeur = 0.25

# Création de la figure
fig, ax = plt.subplots(figsize=(10, 6))

# Barres
bars1 = ax.bar(x - largeur, precision, largeur, label='Précision', color='#3498db', edgecolor='black')
bars2 = ax.bar(x, rappel, largeur, label='Rappel', color='#e67e22', edgecolor='black')
bars3 = ax.bar(x + largeur, f1, largeur, label='F1-score', color='#2ecc71', edgecolor='black')

# Personnalisation
ax.set_ylabel('Score', fontsize=12)
ax.set_title('Comparaison des performances – Scoring d’experts', fontsize=14, fontweight='bold')
ax.set_xticks(x)
ax.set_xticklabels(modeles, fontsize=12)
ax.set_ylim(0, 1)
ax.legend(loc='upper right', fontsize=11)
ax.grid(axis='y', linestyle='--', alpha=0.5)

# Ajout des valeurs sur les barres
for bars in [bars1, bars2, bars3]:
    for bar in bars:
        hauteur = bar.get_height()
        ax.text(bar.get_x() + bar.get_width()/2., hauteur + 0.02,
                f'{hauteur:.2f}', ha='center', va='bottom', fontsize=9)

# Encadré texte récapitulatif
texte = f"Meilleur modèle : Gradient Boosting\n(F1-score = 0,37 vs 0,30)\nPerformances à améliorer avec + de données"
ax.text(0.98, 0.02, texte, transform=ax.transAxes, fontsize=10,
        verticalalignment='bottom', horizontalalignment='right',
        bbox=dict(boxstyle='round', facecolor='#f9f9f9', alpha=0.8))

plt.tight_layout()
plt.savefig('comparaison_modeles_claire.png', dpi=300, bbox_inches='tight')
plt.show()

print("✅ Graphique sauvegardé sous 'comparaison_modeles_claire.png'")