# HexGL — Architecture (état actuel)

Document descriptif de l'état du dépôt `HexGL/` au moment de l'exploration. Il ne contient ni recommandation ni plan de correction.
Les numéros de ligne renvoient aux fichiers tels qu'ils sont actuellement.
Mis à jour après la personnalisation de l'écran d'accueil (identité Vendretigre) : voir `branding.js` et les sections concernées.

## 1. Stack et points d'entrée

### Stack
- Application web **statique** : HTML + JavaScript « global » (pas de modules ES, pas de bundler, pas de `package.json`).
- Rendu 3D : **WebGL via Three.js** (`libs/Three.dev.js`, version de développement ~r50 ; le renderer logue `THREE.WebGLRenderer 50dev`).
- Post-traitement : `libs/postprocessing/*` (EffectComposer, RenderPass, BloomPass, ShaderPass, MaskPass) et `libs/ShaderExtras.js`.
- Source **CoffeeScript** (`*.coffee`) compilée en JS et commitée à côté (`bkcore.coffee/**`, `launch.coffee` → `launch.js`). Les en-têtes indiquent CoffeeScript 1.4.0 (`Timer.js`) et 1.7.1 (`Utils.js`, `launch.js`).
- Audio : Web Audio API (`bkcore/Audio.js`), fichiers `.ogg`.
- Entrées : clavier, tactile, gamepad, orientation, Leap Motion (`libs/leap-0.4.1.min.js`).
- Pas de serveur applicatif : un simple serveur de fichiers statiques suffit (le README cite `python -m SimpleHTTPServer`, commande Python 2). `.htaccess` ne déclare que des types MIME (`.webapp`, `.appcache`). Serveur local utilisé : `python -m http.server 8000` depuis `HexGL/` (Python 3) ; `file://` bloque le chargement des textures.
- Tests : **QUnit 2.26.0** local (`formation/tests/vendor/`), sans Node.js.

### Points d'entrée
| Fichier | Rôle |
|---|---|
| `index.html` | Page unique du jeu : menu, écrans `step-1` à `step-5`, crédits, chargement de tous les scripts dans l'ordre. |
| `branding.js` | Configuration unique de marque (nom, message d'accueil, logo, palette, libellés français du menu, message d'erreur WebGL) et fonctions qui l'appliquent. Exposé en global `window.HEXGL_BRANDING`, chargé en `<head>`. |
| `launch.js` (source : `launch.coffee`) | Script de lancement : branding de l'accueil, options du menu, vérification WebGL, création de `bkcore.hexgl.HexGL`. |
| `formation/tests/index.html` | Page des tests QUnit (charge `bkcore.coffee/Utils.js`, `bkcore.coffee/Timer.js`, `bkcore/hexgl/HexGL.js` et `branding.js`). |
| `formation/tests/ci-chrome.bat` / `ci-chrome.sh` | Lancement headless des tests avec Chrome/Edge, codes de sortie 0/1/2. |
| `libs/Editor.html` | Éditeur tiers (dossier `libs/Editor_files/`), non référencé par le jeu. |
| `manifest.webapp`, `package.webapp`, `package.zip`, `cache.appcache` | Artefacts de packaging Firefox OS / appcache. |

## 2. Flux principal de lancement

1. `index.html` charge `branding.js` en `<head>` : dès son exécution, il pose la palette en variables CSS `--brand-*` sur `<html>`. Il charge ensuite, en fin de `<body>` et dans cet ordre : libs (Leap, Three, ShaderExtras, post-processing, Detector, Stats, DAT.GUI) → contrôleurs CoffeeScript (`Touch`, `Orientation`, `Gamepad`) → `Timer`, `ImageData`, `Utils` → `bkcore/threejs/{RenderManager,Shaders,Particles,Loader}.js` → `bkcore/Audio.js` → `bkcore/hexgl/{HUD,RaceData,ShipControls,ShipEffects,CameraChase,Gameplay}.js` → `tracks/Cityscape.js` → `HexGL.js` → `launch.js`.
2. `launch.js` :
   - appelle `HEXGL_BRANDING.applyContent(document)` : remplit le nom (`#brand-name`), le message (`#brand-welcome`), `#start` et `#s-credits`, et pose le logo en `background-image` de `#title` ; si le logo ne se charge pas, `#brand-name` reçoit la classe `brand-name-fallback` (le nom devient visible) ;
   - construit les options du menu à partir de `HEXGL_BRANDING.menu.options` (préfixe et liste de valeurs par option) ;
   - lit les paramètres d'URL `controlType`, `quality`, `hud`, `godmode` via `bkcore.Utils.getURLParameter` (défauts : clavier, qualité 3, HUD on, godmode off) et attache un clic cyclique sur chaque entrée du menu (`#s-controlType`, `#s-quality`, `#s-hud`, `#s-godmode`) ;
   - teste WebGL (`canvas.getContext("webgl")`) ; sinon `#start` affiche `HEXGL_BRANDING.errors.webgl` (français) et redirige vers `get.webgl.org` ;
   - `#start` → affiche `#step-2` (image d'aide `css/help-<controlType>.png`) ;
   - `#step-2` (clic) → `#step-3` (barre de progression) et appel de `init(...)`.
3. `init()` crée `new bkcore.hexgl.HexGL({... track: 'Cityscape', difficulty: 0 ...})` (exposé en `window.hexGL`), puis `hexGL.load({onLoad, onError, onProgress})`.
4. `HexGL.load` → `Cityscape.load(opts, quality)` : `bkcore.threejs.Loader` charge textures, cubemap, géométries, analyseurs (`collision.png`, `height.png`), images HUD, sons (32 ressources au total observées).
5. `onLoad` → `hexGL.init()` (`initHUD`, `track.buildMaterials`, `track.buildScenes`, `initGameComposer`) → `#step-4` affiché → `hexGL.start()`.
6. `HexGL.start` : `manager.setCurrent("game")`, boucle `requestAnimationFrame` (`update` → `gameplay.update()` + `manager.renderCurrent()`), puis `initGameplay()` (création de `Gameplay`, `gameplay.start()`, lecture des sons `bg` et `wind`).
7. `Gameplay.update` : machine à états à `step` (0→4 compte à rebours « 3/2/1/Go », 4 = course, 100 = fin). À la fin, `onFinish` → `shipControls.terminate()` + `HexGL.displayScore`.
8. Écran de fin : `#step-5` ; un clic recharge la page (`window.location.reload()`). `Échap` appelle `HexGL.reset()` (relance la course).

## 3. Modules, fichiers et assets

### Branding de l'écran d'accueil (`branding.js`, racine)
Script global (pas de module) qui est le seul point de configuration de l'identité Vendretigre. Structure de `window.HEXGL_BRANDING` :
- `name`, `welcomeMessage`, `logo` (`src`, `alt`), `errors.webgl` ;
- `palette` : six couleurs `#RRGGBB` (`noirProfond`, `charbon`, `orTigre`, `ambre`, `ivoire`, `bronze`), exposées en variables CSS `--brand-<nom-en-kebab>` ;
- `menu` : `start`, `credits`, et `options` (`controlType`, `quality`, `hud`, `godmode`) avec un `prefix` et une liste `values` ;
- `ids` (identifiants des éléments de l'accueil) et `fallbackClass` ;
- fonctions `applyPalette(root)` (exécutée au chargement du fichier) et `applyContent(doc, options)` (appelée par `launch.js`).

Les règles de l'accueil de `css/multi.css` (`#global`, `#title`, `#brandtext`, `#brand-name`, `#brand-welcome`, `#menu`, `#start`) ne lisent que `var(--brand-*)`, sans valeur de repli.

### Code applicatif (`bkcore/`)
| Fichier | Lignes | Rôle |
|---|---|---|
| `hexgl/HexGL.js` | 446 | Objet principal : options, renderer, composer, HUD, gameplay, écran de score, `tweakShipControls` (réglages par difficulté). |
| `hexgl/Gameplay.js` | 230 | Modes de jeu, compte à rebours, tours, checkpoints (lus dans la texture de collision), fin de course. |
| `hexgl/ShipControls.js` | 806 | Physique/pilotage du vaisseau, entrées clavier/tactile/gamepad/Leap/orientation, collisions, hauteur, boosters, bouclier. |
| `hexgl/ShipEffects.js` | 186 | Effets du vaisseau (particules, boosters). |
| `hexgl/CameraChase.js` | 72 | Caméra de poursuite. |
| `hexgl/HUD.js` | 269 | HUD dessiné sur canvas 2D (vitesse, bouclier, temps, tours, messages). |
| `hexgl/RaceData.js` | 98 | Enregistrement / import / export / interpolation de trajectoires (replay). |
| `hexgl/Ladder.js` | 51 | Classement en ligne (non chargé par `index.html`). |
| `hexgl/tracks/Cityscape.js` | 521 | Seul circuit actif : spawn, checkpoints, listes d'assets par qualité, matériaux, scènes, composants. |
| `threejs/RenderManager.js` | — | Gestion de plusieurs scènes/caméras (`game`, `sky`). Licence MIT dans l'en-tête. |
| `threejs/Loader.js`, `Shaders.js`, `Particles.js` | — | Chargement d'assets, shaders (`normal`, `normalV`, `hexvignette`…), système de particules. |
| `threejs/Preloader.js` | — | Préchargeur (non chargé par `index.html`). |
| `Audio.js` | 141 | Wrapper Web Audio ; initialisé à l'inclusion du script (`bkcore.Audio.init()`). |

### Code CoffeeScript compilé (`bkcore.coffee/`)
`Timer`, `Utils`, `ImageData`, `controllers/{Touch,Orientation,Gamepad}Controller`, `threejs/Particles` : chaque `.coffee` a son `.js` compilé voisin. `Utils.js` et `Timer.js` sont les fichiers de `bkcore.coffee/` référencés par les tests. `bkcore.coffee/tests.html` charge `Timer.js`, `ImageData.js` et `../libs/Three.r53.js` (seul usage de `Three.r53.js`).

### Assets
- `textures/` (4,2 Mo) et `textures.full/` (5,3 Mo) : même arborescence, le README demande de permuter les deux dossiers pour les textures pleine taille. Contenu : vaisseau `feisar`, circuit `cityscape` (+ `scrapers1/2`, `start`), HUD, particules, skybox `dawnclouds`, `bonus/base`.
- `geometries/` (1,3 Mo) : modèles Three.js JSON (`ships/feisar`, `tracks/cityscape/*`, `booster`, `bonus/base`, `tracks/edge/track.js`).
- `audio/` (2,1 Mo) : `bg`, `boost`, `crash`, `destroyed`, `wind` (`.ogg`) + `LICENSE`.
- `replays/cityscape-casual/bkcore.replay.json` (604 Ko) : tableau de lignes `[temps, x, y, z, qx, qy, qz, qw]`.
- `css/` : `multi.css`, `fonts.css` (police `BebasNeueRegular`), images d'aide (`help-0..3.png`) et mobile, `logo-vendretigre.png` (copie de `formation/identite/logo.png` : PNG opaque RGB 1536×1024, fond noir pur, environ 1,1 Mo), `title.png` et `bg.jpg` (plus référencés par `index.html`, `multi.css`, `launch.js` ni `branding.js`).
- `formation/` : `identite/` (charte graphique Vendretigre en PDF + `logo.png` ; `logoold.png` est un ancien logo), `tickets/company-event.md` (demande de personnalisation de l'écran d'accueil), `tests/`.
- Périmètre du branding : seul l'écran d'accueil (`#step-1`) a l'identité Vendretigre et des textes français. L'aide aux commandes, le chargement, l'écran de fin et les crédits gardent l'apparence et l'anglais d'origine ; le titre d'onglet, les métadonnées et l'analytics sont inchangés.
- Racine : icônes `icon_*.png`, `favicon.png`, `package.zip` (3,1 Mo).

## 4. Dépendances et zones legacy à risque

### Dépendances
- **Three.js dev (~r50)** : API ancienne (`THREE.Sprite({...})`, `texture` dans les uniforms, `lerpSelf`/`slerpSelf`, `geometry.computeTangents()`), incompatible avec les versions récentes.
- Bibliothèques tierces embarquées sans gestionnaire de paquets : Leap 0.4.1, DAT.GUI, Stats, Detector, jQuery 1.8 / Kinetic / Ace (dans `libs/Editor_files/`).
- `libs/Three.dev.js` (utilisé) et `libs/Three.r53.js` (non utilisé par le jeu) coexistent.
- Google Analytics (`ga.js`, `UA-26274524-4`) chargé depuis `index.html` ; métadonnées Open Graph, favicon et liens de partage pointant vers `hexgl.bkcore.com`, `twitter.com`, `facebook.com`.
- Compilation CoffeeScript : aucun outil ni script de build dans le dépôt ; les `.js` générés sont la référence exécutée. `launch.coffee` et `launch.js` sont donc modifiés à la main en parallèle (le branding y a été branché des deux côtés).

### Zones legacy à risque
- **Espace de noms global `bkcore`** : tout s'exécute via variables globales et un ordre de chargement strict dans `index.html`.
- **`ShipControls.js` (806 lignes)** : logique de physique, d'entrées multiples et de collisions dans un seul constructeur/prototype, fortement couplée à `HexGL` (`ctx`), Three.js et au DOM.
- **`Cityscape.js`** : mélange chargement d'assets, matériaux, construction de scène et logique de composants ; branches de chargement différentes selon `quality`.
- **Lecture des checkpoints dans une image** (`Gameplay.checkPoint`, `bkcore.coffee/ImageData`) : la logique de course dépend des pixels de `collision.png`.
- **Réglage de difficulté** appliqué par mutation directe de propriétés de `ShipControls` (`HexGL.tweakShipControls`, appelé depuis `Cityscape.js:435`).
- **Chemins de packaging obsolètes** (voir §6).
- Un reliquat de verrouillage de domaine : `this.a = window.location.href` (HexGL.js:20) et un test commenté `//if(this.a[15] == "o")` autour de `raf()` (HexGL.js:105).
- **Dépendance de `launch.js` à `branding.js`** : `launch.js` lit `window.HEXGL_BRANDING` sans repli ; si `branding.js` n'est pas chargé avant, `launch.js` lève une `TypeError` et le menu ne se construit pas. Sans `branding.js`, les variables `--brand-*` n'existent pas non plus et les couleurs de l'accueil ne sont pas définies. `HEXGL_BRANDING` est un global hors de l'espace de noms `bkcore`, car il est chargé avant celui-ci.
- **Contrat implicite entre `branding.js`, `launch.js` et `index.html`** : l'ordre et le nombre des valeurs de `menu.options` correspondent aux indices utilisés par `launch.js` (4 valeurs pour `controlType` et `quality`, 2 pour `hud` et `godmode` ; `controlType` choisit aussi l'image `help-<n>.png`). Les identifiants de `ids` correspondent à ceux de `index.html`.
- Licences hétérogènes : README « MIT » ; en-têtes des fichiers `bkcore/hexgl/*` « Creative Commons Attribution-NonCommercial 3.0 » ; `RenderManager.js` « MIT ».

## 5. Fonctions et modules testables automatiquement

### Déjà couverts par QUnit (`formation/tests/browser-tests.js`)
`formation/tests/index.html` charge `bkcore.coffee/Utils.js`, `bkcore.coffee/Timer.js`, `bkcore/hexgl/HexGL.js` et `branding.js`. `browser-tests.js` contient 21 tests (94 assertions mesurées après l'ajout du branding), répartis en modules :
- `Utils` : `updateClass` (ajout, suppression, identifiant inexistant), `getOffsetTop` (objets simulés parent/enfant), `getURLParameter` (dépend du paramètre `hexgl_poc=ok` que la page ajoute elle-même par redirection), `isTouchDevice` ;
- `Timer` : `zfill`, `msToTime`, `msToTimeString`, état initial, `start`/`update`/`pause` avec horloge simulée ;
- `HexGL.prototype.tweakShipControls` sur un faux contexte ;
- `branding` (7 tests) : structure de la configuration (textes non vides, six couleurs `#RRGGBB`, options du menu 4/4/2/2), `applyPalette`, `applyContent` sur un DOM de test, classe de repli quand le logo ne se charge pas. Aucun test ne fige de valeur de marque ; le test de repli attend 500 ms.

L'exécution `ci-chrome.bat` retourne `STATUT=TESTS_REUSSIS CODE=0`. Le statut « pass » exige `count >= 4` (browser-tests.js:19).

### Candidats testables sans WebGL (observés, non testés aujourd'hui)
| Cible | Pourquoi c'est testable |
|---|---|
| `bkcore.Utils.isTouchDevice`, `scrollTo`, `request` | Dépendent de `window`/`navigator`/`XMLHttpRequest`, simulables. |
| `bkcore.Utils.createNormalMaterial`, `projectOnScreen` | Requièrent `THREE` et `bkcore.threejs.Shaders` chargés ; pas de contexte WebGL pour construire le matériau. |
| `bkcore.hexgl.RaceData` (`tick`, `export`, `import`, `reset`, `applyInterpolated`) | Nécessite `THREE.Vector3/Quaternion` et un `shipControls` factice (`getPosition`, `getQuaternion`, `teleport`). |
| `bkcore.hexgl.Gameplay` (`start`, `update`, `end`, `checkPoint`, modes) | Avec `hud: null`, un `shipControls`, un `analyser` et un `track` factices ; la machine à états ne dépend que de `bkcore.Timer`. |
| `bkcore.ImageData` (`bkcore.coffee/ImageData.js`) | Lecture de pixels depuis un canvas 2D (non lu en détail lors de l'exploration). |

### Difficilement testables automatiquement
`HexGL` (constructeur crée un `THREE.WebGLRenderer`), `ShipControls` (physique + entrées + dépendances Three/DOM), `Cityscape` (chargement d'assets réseau, scènes), `HUD` (canvas), `Audio` (Web Audio, initialisé à l'inclusion), contrôleurs Leap/Gamepad/Orientation (périphériques).

## 6. Bugs, dettes et anomalies remarquables

Constats issus de la lecture du code ; les cas « atteignable ? » précisent s'ils le sont depuis `index.html` tel qu'il est aujourd'hui.

### Erreurs de code
1. `HexGL.js:228` — `JSON.Stringify(...)` (majuscule) : `JSON.Stringify` n'existe pas, `TypeError` au premier record local. Atteignable seulement si `gameover === null` (voir 4).
2. `HexGL.js:222-228, 266-271` — `t = this.track` est un objet ; `'score-'+t+'-'+d` produit la clé `score-[object Object]-casual`. Même condition d'accès que le point 1.
3. `Gameplay.js:101` — `self.end(self.result.REPLAY)` : `self.result` est un nombre ; la constante est `self.results.REPLAY`. `end` reçoit `undefined`. Le mode `replay` n'est pas sélectionnable depuis `launch.js`.
4. `Gameplay.js:25` accepte `'survival'` (clé de `this.modes`) alors que `modes.survival` vaut `null` : `this.modes[this.mode].call(this)` (Gameplay.js:211) lèverait une `TypeError` en course. Non sélectionnable depuis `launch.js`.
5. `RaceData.js:50` — `tick` incrémente `this.rate` (`this.rate++`) et non `this.rateState` ; `rateState` reste à 1, donc chaque appel enregistre un échantillon, et `rate` croît sans borne. Le commentaire `// 1 / rate` indique un échantillonnage prévu.
6. `RaceData.js:58-62` — dans `applyInterpolated`, `this.data[this.seek]` est lu (ligne 58) avant la vérification `if(this.seek < 0)` (ligne 62).
7. `Ladder.js:20, 36, 42` — références à `bkcore.Ladder` (au lieu de `bkcore.hexgl.Ladder`) ; `Ladder.js:36` contient `!x == undefined` (toujours faux). `Ladder.js` n'est pas chargé par `index.html`, mais `HexGL.displayScore` (lignes 236 et 273) référence `bkcore.hexgl.Ladder`.
8. `bkcore.coffee/Utils.js:231` (`isTouchDevice`) — `navigator.MaxTouchPoints` (majuscule) : propriété inexistante (le nom standard est `maxTouchPoints`) ; le test ne s'appuie que sur `ontouchstart` en pratique.
9. `Utils.js` (`request`) — boucle `0 <= _ref ? _i <= _ref` qui itère jusqu'à `XMLHttpFactories.length` inclus (index hors tableau, intercepté par `try/catch`) ; en POST l'URL est suffixée de `?qdata` à chaque clé de `data`.
10. `Timer.js` (`msToTime`) — clé `ms` dupliquée dans l'objet retourné ; `msToTimeString` remplit `ms` sur 4 chiffres (`zfill(time.ms, 4)`).
11. `HexGL.js:81-87` — l'écouteur `keydown` (Échap → `reset`) est posé dans le constructeur ; `reset` utilise `this.manager.get('game')` et `this.gameplay`, tous deux non initialisés tant que `init`/`start` n'ont pas eu lieu.
12. Chemin de fin de course : `launch.js` passe `gameover: $('step-5')`, donc `displayScore` retourne tôt (HexGL.js:192-198). Tout le code de score local, de ladder et de partage (lignes 200-280) n'est exécuté que si `gameover` est `null`, cas que `index.html` ne produit pas.

### Incohérences de packaging
- `cache.appcache` référence `bkcore/Timer.js`, `bkcore/ImageData.js`, `bkcore/Utils.js` ; ces fichiers existent dans `bkcore.coffee/`, pas dans `bkcore/`. Le manifeste est aussi étiqueté `v1.0.1-ffos-201302192207`.
- `manifest.webapp` : `launch_path` = `/index-mobile.html`, fichier absent de la racine (seul `index.html` existe).
- `package.zip` (3,1 Mo, committé) : contenu non inspecté (outil `unzip` absent de l'environnement d'exploration).
- `index.html` : `<link rel="icon">` pointe vers `http://hexgl.bkcore.com/favicon.png` (externe), alors que `favicon.png` est présent à la racine.
- `README.md` : commande `python -m SimpleHTTPServer` (Python 2) et URL `git://github.com/...`.
- `cache.appcache`, `manifest.webapp` et `package.zip` ne référencent ni `branding.js` ni `css/logo-vendretigre.png`.

### Dettes et dépôt
- Fichiers dupliqués ou parasites : `textures/particles/cloud - Copie.png`, `textures/particles/spark - Copie.png` (suffixe « Copie » d'un système en français).
- Code mort commenté : passe FXAA dans `initGameComposer` (HexGL.js:354-363), `Gameplay.simu()` (état de fin simulé).
- `libs/Three.r53.js`, `libs/Editor.html` + `libs/Editor_files/`, `bkcore/threejs/Preloader.js`, `bkcore/hexgl/Ladder.js` : présents mais non chargés par `index.html`.
- `bkcore/threejs/Particles.js` et `bkcore.coffee/threejs/Particles.js` coexistent avec des contenus différents (191 vs 210 lignes) ; `index.html` charge celui de `bkcore/threejs/`.
- `Utils.URLParameters` est mis en cache de façon statique (`getURLParameter`) : le premier appel fige les paramètres de l'URL.
- `index.html` : la ligne « Technologies » des crédits cite LeapMotion et CoffeeScript ; le jeu embarque aussi Analytics (voir §4).
- Logo en double : `formation/identite/logo.png` et `css/logo-vendretigre.png` (copie identique, environ 1,1 Mo chacun) ; `css/title.png` et `css/bg.jpg` ne sont plus référencés.
- `css/multi.css` : `html, body` a le fond `--brand-noir-profond` (blanc auparavant), ce qui est global à la page et non limité à l'accueil. `#title` utilise `mix-blend-mode: lighten` pour fondre dans le fond le noir pur du logo (PNG opaque).
- Tests : `HexGL/.gitignore` contient `.DS_Store` et `/HexGL/formation/tests/rapport_erreur.html` ; ce second motif commence par `/HexGL/`, donc relatif à la racine du dépôt git (le dossier parent de `HexGL/`).
