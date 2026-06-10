import matplotlib.pyplot as plt

# Données
modeles = ['Random Forest', 'Gradient Boosting']
f1_scores = [0.300, 0.370]
couleurs = ['#e74c3c', '#2ecc71']  # rouge pour moins bon, vert pour meilleur

# Création du graphique
fig, ax = plt.subplots(figsize=(8, 5))
bars = ax.bar(modeles, f1_scores, color=couleurs, edgecolor='black', linewidth=1.2)

# Ajouter les valeurs sur les barres
for bar in bars:
    hauteur = bar.get_height()
    ax.text(bar.get_x() + bar.get_width()/2., hauteur + 0.01,
            f'{hauteur:.3f}', ha='center', va='bottom', fontsize=12, fontweight='bold')

# Personnalisation
ax.set_ylim(0, 0.5)
ax.set_ylabel('F1-score (meilleur = 1)', fontsize=12)
ax.set_title('Comparaison des modèles pour le scoring des CV', fontsize=14, fontweight='bold')
ax.axhline(y=0.37, color='gray', linestyle='--', alpha=0.5)
ax.text(0.98, 0.38, 'Meilleur modèle', transform=ax.transAxes, fontsize=10,
        verticalalignment='bottom', horizontalalignment='right', color='green')

# Légende simple
ax.text(0.5, -0.12, 'Plus le F1-score est proche de 1, meilleur est le modèle.\nGradient Boosting est retenu (0,37 contre 0,30).',
        transform=ax.transAxes, fontsize=10, ha='center', va='top', style='italic')

plt.tight_layout()
plt.savefig('comparaison_f1_simple.png', dpi=300, bbox_inches='tight')
plt.show()

print("✅ Diagramme sauvegardé : comparaison_f1_simple.png")