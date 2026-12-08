# Plan — Personnalisation de l'écran d'accueil Vendretigre

Basé sur `work/001-company-event-acme/spec.md` et `docs/architecture.md`. Plan validé par le commanditaire ; aucune implémentation à ce stade.

## 1. Objectif

Appliquer l'identité Vendretigre à l'écran d'accueil (logo, palette, nom, message « C'est bientôt vendredi ! », menu en français) avec le moins de changements possible. Le gameplay et le code de jeu ne sont pas touchés.

## 2. État actuel et architecture concernée

- L'écran d'accueil est le bloc `#step-1` de `index.html`.
- Son style est dans `css/multi.css` : `#global` (fond `bg.jpg`), `#title` (image `title.png`), `#menu` (bleu `#4190bb`, survol et start en orange).
- Les libellés « Controls: », « Quality: », les valeurs (KEYBOARD, LOW…) et « WebGL is not supported! » sont écrits en dur dans `launch.js`. Sa source `launch.coffee` est versionnée à côté, et il n'y a aucun compilateur dans le dépôt.
- « Start » et « Credits » sont en dur dans `index.html`.
- Environnement : Python 3.15.2 est disponible (PHP absent). Les tests passent par `ci-chrome.bat` (Chrome ou Edge headless, sans Node).
- `logo.png` fait 1536×1024, au format RGB (pas de transparence), avec fond noir et marges incluses.

## 3. Approche technique

- **Un seul fichier de configuration**, `branding.js`, chargé en `<head>`. C'est un script global sans module ni build, comme le reste du dépôt. Il contient tout le contenu de marque et deux fonctions d'application :
  - une fonction qui pose la palette en variables CSS (`--brand-*`) sur la racine, immédiatement, pour éviter un flash de l'ancien fond clair ;
  - une fonction qui remplit les textes de l'accueil et branche le logo, appelée par `launch.js`.
- `multi.css` ne contient plus aucune couleur d'accueil en dur. Il lit uniquement les variables `--brand-*`, sans valeur de repli, afin que la palette n'existe qu'à un seul endroit.
- Le logo passe en `background-image` sur `#title`, ce qui conserve la mise en page actuelle et le rapport d'aspect. Le nom en texte est un élément masqué visuellement, qui devient visible si le logo ne charge pas (EF-2, critères 2 et 12).
- Les libellés du menu et le message d'erreur WebGL sont lus depuis la configuration.

## 4. Fichiers et modules impactés

| Fichier | Changement |
|---|---|
| `branding.js` (nouveau, racine) | Configuration et fonctions d'application |
| `css/logo-vendretigre.png` (nouveau) | Copie de `formation/identite/logo.png`. L'original n'est pas modifié. |
| `index.html` | Une balise `<script>` en `<head>` ; éléments nom et message dans `#step-1` |
| `css/multi.css` | Seules les règles de l'accueil changent : `#global`, `#title`, `#menu`, `#start`, plus les styles du nom et du message |
| `launch.js` et `launch.coffee` | Libellés lus depuis la config (même édition dans les deux, à la main) |
| `formation/tests/index.html`, `browser-tests.js` | Ajout de `branding.js` et de tests de structure |
| `formation/tests/captures/reference-ecran-accueil.png` | Régénérée à la fin |

Non touchés : `bkcore/**`, `bkcore.coffee/**`, `libs/**`, `tracks`, `title.png`, `bg.jpg` (restent présents mais inutilisés).

## 5. Structure des données de branding

```
HEXGL_BRANDING
├─ name                      "Vendretigre"
├─ welcomeMessage            "C'est bientôt vendredi !"
├─ logo                      chemin du logo (+ texte alternatif)
├─ palette                   noirProfond, charbon, orTigre, ambre, ivoire, bronze  (#RRGGBB)
├─ menu                      libellés FR : démarrer, crédits ; pour chaque option
│                            (commandes, qualité, HUD, godmode) : préfixe + liste de valeurs
├─ errors                    message « WebGL non supporté »
└─ fonctions d'application   appliquer la palette · appliquer le contenu
```

Modifier le message, le nom ou une couleur se fait uniquement dans ce fichier.

## 6. Décisions techniques principales

1. **Configuration en JS global, pas en JSON.** Un JSON chargé par XHR serait asynchrone et provoquerait un flash. Il pourrait aussi échouer en `file://`.
2. **Variables CSS, sans repli dupliqué.** Elles respectent le point unique de configuration. Le navigateur cible (Chrome, Edge) les supporte.
3. **`launch.js` et `launch.coffee` modifiés à la main, de façon identique.** Les libellés ne peuvent pas être surchargés de l'extérieur, car `launch.js` réécrit le texte à chaque clic. Aucun outil ne sera introduit pour compiler.
4. **Logo copié dans `css/`.** Les assets du jeu y vivent, et le jeu ne dépend plus du dossier de formation.
5. **Pas de repli sur l'ancien texte anglais.** Si `branding.js` manque, l'accueil se casse franchement. C'est assumé, car le fichier est versionné avec le reste.
6. **`lang`, titre d'onglet et analytics inchangés** (hors périmètre).

## 7. Risques et compatibilité

- **Rectangle noir autour du logo.** Le fichier est opaque. Si son noir diffère de `#080706`, un rectangle sera visible. À mesurer ; si besoin, correctif CSS sans retoucher le fichier.
- **Superposition logo et menu** à 1024×768 : le logo occupe la moitié haute et le menu monte depuis le bas. Il faut ajuster visuellement.
- **Accents de la police Bebas Neue** (webfont de 2012) : à vérifier sur « Démarrer », « Qualité », « Crédits » ; sinon repli sur Arial déjà prévu dans la pile de polices.
- **Dérive** entre `launch.coffee` et `launch.js` : contrôlée par relecture du diff.
- **Cache navigateur** pendant les tests : rechargement forcé.
- **Hors risque** : Three.js, la physique et les circuits ne sont pas modifiés.

## 8. Stratégie de tests et de vérification

Commandes, toutes sans Node :

- Lancer le jeu : `python -m http.server 8000` depuis `HexGL/`, puis `http://localhost:8000/?quality=0`. Le serveur est nécessaire, car `file://` bloque le chargement des textures.
- Tests : `cmd //c "formation\tests\ci-chrome.bat"`, code attendu 0.
- DOM final : `chrome --headless=new --dump-dom --virtual-time-budget=5000 <URL>`, puis recherche des textes anglais.
- Captures : `chrome --headless=new --screenshot=… --window-size=1280,720 <URL>` (puis 1920×1080 et 1024×768).

Tests QUnit ajoutés (ils ne figent aucune valeur de marque) :

- la configuration a toutes les clés attendues, non vides ;
- les couleurs sont au format `#RRGGBB` ;
- la fonction de contenu remplit le DOM avec les valeurs de la configuration ;
- le nom devient visible quand le chargement du logo échoue.

Le skill `/run-hexgl` repose sur Node : il est écarté ici.

## 9. Plan d'implémentation en 3 petites étapes

Aucun commit pendant l'implémentation. Le commit se fait après la validation finale.

### Étape 1 — Configuration et tests, sans effet visible

- Créer `branding.js` et copier le logo dans `css/`.
- Ajouter les tests QUnit.
- **Vérifier** : `ci-chrome.bat` retourne le code 0 avec au moins 4 tests ; le jeu ne change pas en lançant `python -m http.server`.
- **Retour arrière** : supprimer 2 fichiers et annuler l'ajout dans les tests.

### Étape 2 — Branchement de l'accueil

- Modifier `index.html`, `multi.css`, `launch.js` et `launch.coffee`.
- **Vérifier** :
  - le DOM final (`--dump-dom`) ne contient plus aucun libellé anglais ;
  - une recherche des anciennes couleurs (`#4190bb`, `#f66439`, `#f8854b`) dans les règles d'accueil ne donne rien ;
  - les captures à 1920×1080, 1280×720 et 1024×768 sont sans chevauchement, avec logo non déformé et espace autour ;
  - le repli du logo fonctionne (renommage temporaire du fichier, puis restauration) ;
  - les clics du menu fonctionnent (cycle commandes, qualité, HUD, crédits) ;
  - `ci-chrome.bat` retourne 0.
- **Retour arrière** : annuler les modifications de ces 4 fichiers.

### Étape 3 — Validation finale

- Calculer les contrastes de la palette avec un script Python (seuil 4,5:1).
- Régénérer `reference-ecran-accueil.png` (1280×720, `?quality=0`).
- Faire un parcours manuel : accueil → aide → chargement → compte à rebours → course → fin.
- Contrôler `git diff --stat` : aucun fichier de `bkcore/**` ni de `libs/**` ne doit apparaître.
- Dérouler les 13 critères d'acceptation de la spec. Dresser le bilan sans commit.
