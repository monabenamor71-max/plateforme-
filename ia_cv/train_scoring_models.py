import matplotlib.pyplot as plt
import numpy as np

# Données issues de votre exécution (à adapter si besoin)
modeles = ['Random Forest', 'Gradient Boosting']
precision = [0.23, 0.30]   # valeurs pour la classe 1 (accepté) - weighted average
rappel = [0.23, 0.27]
f1_score = [0.3000, 0.3699]
# Temps d'entraînement approximatifs (secondes) - si vous ne les avez pas, mettez des valeurs fictives ou 0
temps_train = [1.2, 1.5]   # à remplacer par les vrais temps si vous les avez relevés

# Préparation des données pour le graphique
x = np.arange(len(modeles))  # positions des groupes
width = 0.2  # largeur des barres

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))

# Graphique 1 : Métriques de classification
ax1.bar(x - width, precision, width, label='Précision', color='#1f77b4')
ax1.bar(x, rappel, width, label='Rappel', color='#ff7f0e')
ax1.bar(x + width, f1_score, width, label='F1-score', color='#2ca02c')
ax1.set_xticks(x)
ax1.set_xticklabels(modeles)
ax1.set_ylim(0, 1)
ax1.set_ylabel('Score')
ax1.set_title('Comparaison des performances (classe "Accepté")')
ax1.legend()
ax1.grid(axis='y', linestyle='--', alpha=0.7)

# Graphique 2 : Temps d'entraînement (si disponible)
ax2.bar(modeles, temps_train, color=['#d62728', '#9467bd'])
ax2.set_ylabel('Temps (secondes)')
ax2.set_title('Comparaison des temps d\'entraînement')
ax2.grid(axis='y', linestyle='--', alpha=0.7)

plt.tight_layout()
plt.savefig('comparaison_modeles.png', dpi=300, bbox_inches='tight')
plt.show()

print("✅ Graphique sauvegardé sous 'comparaison_modeles.png'")