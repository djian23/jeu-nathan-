# 🚀 Math Blaster Academy

Jeu éducatif de maths pour enfants de CE2, CM1 et CM2 (8-11 ans).

Le joueur lance des "rayons de savoir" sur des cibles colorées contenant des réponses mathématiques. Ambiance arcade spatiale, 100 % non violent, entièrement dans le navigateur.

---

## 🎮 Comment lancer le jeu

### En local (sans serveur)
Double-cliquez sur `index.html` — le jeu s'ouvre directement dans votre navigateur.

### Avec un mini-serveur (optionnel)
```bash
# Python 3
python -m http.server 8080
# Puis ouvrir http://localhost:8080
```

---

## 🚀 Publier sur Netlify

### Option A — Glisser-déposer (le plus simple)
1. Allez sur [netlify.com](https://netlify.com) et créez un compte gratuit.
2. Glissez le dossier entier du jeu dans la zone "Deploy" du tableau de bord.
3. Votre jeu est en ligne en 30 secondes, sur une URL du type `https://votre-jeu.netlify.app`.

### Option B — Via GitHub
1. Poussez ce dépôt sur GitHub.
2. Dans Netlify : **New site → Import an existing project → GitHub**.
3. Sélectionnez le dépôt.
4. Réglages de build : laissez tout vide (pas de build command, publish directory = `/`).
5. Cliquez **Deploy site**.

---

## ✏️ Comment modifier les questions

Toutes les questions sont générées dans **`game.js`**.

### Ajouter une question de type "problème"
Trouvez la fonction `getProblems(level)` dans `game.js`.  
Chaque entrée est une fonction qui retourne un objet de la forme :

```js
() => {
  const a = randInt(2, 10);
  const b = randInt(1, 5);
  const answer = a * b;
  return {
    type: 'problem',
    text: `${a} boîtes de ${b} crayons = ? crayons`,
    answer: answer,
    explanation: `${a} × ${b} = ${answer} crayons.`
  };
}
```

Ajoutez simplement votre fonction à la liste du niveau souhaité (`'ce2'`, `'cm1'` ou `'cm2'`).

### Modifier les plages de nombres
- Additions CE2 : cherchez `buildAddSubQuestion` → bloc `level === 'ce2'` → changez `randInt(10, 90)`.
- Multiplications : cherchez `buildMultiQuestion` → modifiez le tableau `tables`.

---

## 📚 Comment ajouter un niveau

1. Dans `index.html`, ajoutez un bouton dans `.level-buttons` :
```html
<button class="level-btn" data-level="6eme">
  <span class="level-icon">⭐⭐⭐⭐</span>
  <span class="level-name">6ème</span>
  <span class="level-desc">11-12 ans</span>
</button>
```

2. Dans `game.js`, ajoutez les cas `level === '6eme'` dans chaque fonction `build*Question`.

3. Dans `getProblems`, ajoutez un bloc `if (level === '6eme') return [...]`.

---

## 🎨 Comment changer les couleurs

Toutes les couleurs sont centralisées dans les **variables CSS** au début de `style.css` :

```css
:root {
  --color-bg: #0a0a2e;           /* Fond de page */
  --color-primary: #7c3aed;      /* Violet principal */
  --color-primary-light: #a78bfa;
  --color-accent: #f59e0b;       /* Or/jaune (score, record) */
  --color-accent2: #10b981;      /* Vert (timer, boutons mode) */
  --color-danger: #ef4444;       /* Rouge (vies perdues) */
}
```

Pour les couleurs des cibles, modifiez le tableau `TARGET_COLORS` dans `game.js` :
```js
const TARGET_COLORS = [
  ['#7c3aed', '#a78bfa'],  // [couleur foncée, couleur claire]
  ...
];
```

---

## 📁 Structure du projet

```
math-blaster-academy/
├── index.html   → Structure HTML (écrans accueil / jeu / fin)
├── style.css    → Styles, animations, responsive
├── game.js      → Logique de jeu, génération de questions, canvas
└── README.md    → Ce fichier
```

---

## 🧠 Pédagogie

Après chaque mauvaise réponse, le jeu affiche une **explication courte et adaptée** à l'âge de l'enfant. Exemple pour `7 × 8` :

> "7 × 8, c'est 7 groupes de 8. Donc 8 + 8 + 8 + 8 + 8 + 8 + 8 = 56."

Le meilleur score est sauvegardé automatiquement via `localStorage` (aucun serveur nécessaire).

---

## 📄 Licence

Projet libre — utilisez, modifiez et partagez librement !
