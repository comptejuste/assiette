# Assiette

App web installable : des plats choisis pour ton objectif sportif, une semaine de repas avec sa liste de courses, les recettes pas à pas et un journal alimentaire qui se remplit en photo.

- L'app est publiée sur GitHub Pages (branche `gh-pages`, contenu de `dist/`).
- Le scan et les questions passent par deux fonctions Netlify (`netlify/functions`).
- Toutes les données restent sur le téléphone.

```
npm install
npm run dev
npm test
npm run build
```

Réglages des fonctions : `MODELE_SCAN`, `MODELE_QUESTION`, `SCANS_PAR_JOUR` (40), `SCANS_PAR_MOIS` (400), `QUESTIONS_PAR_JOUR` (40), `QUESTIONS_PAR_MOIS` (400), `MODELE_RECETTE`, `RECETTES_PAR_JOUR` (40), `RECETTES_PAR_MOIS` (400).

Valeurs nutritionnelles : USDA FoodData Central, complétées par des étiquettes. Photos des plats générées par IA.
