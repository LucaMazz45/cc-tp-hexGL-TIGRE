# Spec — Personnalisation événementielle de l'écran d'accueil HexGL (Vendretigre)

Sources du besoin :
- `formation/tickets/company-event.md` (source de vérité du besoin) ;
- `formation/identite/Charte_graphique_Vendretigre.pdf` et `formation/identite/logo.png` (contraintes d'identité visuelle). Le ticket écrit `charte_graphique_Vendretigre.pdf` : c'est ce même fichier. `charte_graphique_acme.pdf` et `logoold.png` sont d'anciens documents à ignorer ;
- `docs/architecture.md` (état actuel du jeu).

## 1. Contexte et objectif

Vendretigre (marque d'organisation de soirées et d'événements nocturnes) veut utiliser HexGL lors d'un événement d'entreprise. L'écran d'accueil actuel porte l'identité d'origine du jeu (HexGL / BKcore : fond clair, titre HexGL, menu bleu et orange, libellés en anglais).

**Objectif** : l'écran d'accueil doit être immédiatement identifiable comme Vendretigre (fond sombre, accent or, logo, nom, message d'accueil), conformément à la charte, **sans modifier le gameplay**.

## 2. Exigences fonctionnelles

Elles reprennent les quatre éléments du ticket (logo, couleurs, nom, message) ; EF-5 vient d'une décision du commanditaire.

- **EF-1 Logo** : l'écran d'accueil affiche le logo Vendretigre fourni (`logo.png`) à la place du titre HexGL d'origine.
- **EF-2 Nom de l'entreprise** : le nom « Vendretigre » est présent sur l'écran d'accueil. Il est lisible à l'écran dans le logo ; il figure aussi en texte dans la page, et ce texte devient visible si le logo ne s'affiche pas (voir §6). Aucune seconde mention visible du nom n'est exigée quand le logo s'affiche.
- **EF-3 Message d'accueil** : le message « C'est bientôt vendredi ! » est affiché sur l'écran d'accueil.
- **EF-4 Couleurs de la charte** : les couleurs de l'écran d'accueil (fond, texte, menu, accents) sont issues de la palette de la charte :
  noir profond `#080706`, charbon `#17120D`, or tigre `#D99020`, ambre lumineux `#FFAE24`, ivoire chaud `#F3E9D7`, bronze grisé `#A99B86`.
- **EF-5 Langue** : tout le texte visible de l'écran d'accueil est en français, y compris les entrées du menu (démarrage, commandes, qualité, HUD, crédits) et leurs valeurs affichées.
- **EF-6 Menu fonctionnel** : toutes les fonctions actuelles du menu sont conservées (démarrer, changer le type de commandes, la qualité, le HUD, ouvrir et fermer les crédits, pré-sélection par les paramètres d'URL existants, entrée godmode toujours masquée).

## 3. Comportements attendus

- À l'ouverture du jeu, l'utilisateur voit un fond sombre, le logo Vendretigre, le message d'accueil et le menu, sans aucun élément visuel d'origine HexGL/BKcore (titre HexGL, fond clair, bleu d'origine).
- L'entrée de démarrage est l'action prioritaire de l'écran et se distingue des autres entrées du menu.
- Le survol et le clic sur les entrées du menu gardent un retour visuel, aux couleurs de la charte.
- Après clic sur démarrer, l'enchaînement des écrans suivants est identique à l'actuel (aide aux commandes, chargement, course, fin).
- Le message et les entrées du menu restent lisibles sur les écrans d'ordinateur et d'événement (voir critère 10).

## 4. Contraintes

- **Gameplay inchangé** (ticket) : physique, circuits, difficulté, commandes, sons, HUD en course et règles de course ne changent pas.
- **Charte graphique** :
  - le logo n'est ni déformé, ni incliné, ni recoloré, ni surchargé d'effets nuisant à sa lisibilité ;
  - le logo est posé sur fond noir ou très sombre, avec autour de sa partie visible un espace libre au moins égal à la hauteur des lettres du nom « VENDRETIGRE » dans le logo ;
  - les couleurs chaudes (or, ambre) restent des accents : la base de l'écran est sombre (noir profond / charbon), sans couleur froide dominante ;
  - les titres sont en capitales, dans une sans-serif condensée ou lisible comme le prévoit la charte ;
  - dégradés noirs, lueurs or/ambre et traits fins sont admis avec parcimonie ; fonds détaillés derrière du texte à éviter.
- **Contraintes du projet** (`CLAUDE.md`) : pas de nouveau framework de test, pas de `npm test`, pas de dépendance ; les tests ne doivent pas figer logo, couleurs, textes ou branding.

## 5. Décisions de conception déjà imposées

- Périmètre visuel : **l'écran d'accueil uniquement** (ticket).
- Le logo est celui de `formation/identite/logo.png`, utilisé tel quel (pas de redessin, pas de version simplifiée).
- Orthographe du nom : **Vendretigre**, comme dans la charte et sur le logo (le ticket écrit « Vendretige » : coquille, la charte fait foi).
- Palette : les six couleurs de la charte (EF-4) ; proportions indicatives de la charte (noir profond et charbon 70-80 %, ivoire 10-15 %, or 8-12 %, ambre 2-5 %), non strictes.
- Langue : tout l'écran d'accueil en français (décision du commanditaire).
- **Message d'accueil** : « C'est bientôt vendredi ! » (texte fourni par le commanditaire ; casse, accent et ponctuation normalisés à partir de « c'est bientot vendredi »). Texte fixe, sans date calculée. Il remplace la signature de la charte, qui n'est pas affichée.

### Hypothèses retenues (à valider par le commanditaire)

Ces choix lèvent des ambiguïtés que ni le ticket ni la charte ne tranchent. Si l'un est refusé, la spec est à ajuster.

- **H1 — Appareils** : l'événement utilise des écrans d'ordinateur ou d'événement. Le mobile n'est pas visé, donc la règle de la charte sur la version simplifiée du logo pour petits formats ne s'applique pas.
- **H2 — Message daté** : le message est affiché tel quel, quelle que soit la date de l'événement.
- **H3 — Bouton principal** : la règle « fond or tigre avec texte noir, ambre pour l'action prioritaire », écrite dans la charte pour l'application mobile, est appliquée par analogie au bouton de démarrage.
- **H4 — Fond** : noir profond (ou visuel nocturne très sombre) conforme à la charte. L'animation actuelle du fond et du titre n'est ni exigée ni interdite, tant que la lisibilité est conservée.
- **H5 — Contraste** : « contraste fort » (charte) est vérifié par un rapport d'au moins 4,5:1 entre texte et fond ; ce seuil est un choix du rédacteur.

## 6. Cas limites et gestion des erreurs

- **Logo introuvable ou non chargé** : l'écran reste utilisable ; le nom « Vendretigre » devient visible en texte, avec les couleurs de la charte, et le menu fonctionne.
- **Navigateur sans WebGL** : le comportement actuel est conservé (l'entrée de démarrage est remplacée par un message d'erreur) ; ce message est en français et respecte la charte.
- **Écrans d'ordinateur ou larges** : logo, message et menu restent entièrement visibles, sans déformation ni chevauchement ; le logo garde son rapport d'aspect.
- **Libellés dynamiques du menu** : les valeurs qui changent au clic (commandes, qualité, HUD) restent en français et à jour après chaque clic.
- **Message plus long** : si le texte est modifié plus tard, il reste lisible sans masquer le logo ni le menu.

## 7. Hors périmètre

- Tout changement de gameplay (physique, circuits, difficulté, commandes, sons, effets, performances).
- Les écrans autres que l'accueil : aide aux commandes (qui reste en anglais), chargement, HUD et affichage en course, écran de fin, **écran des crédits** (qui reste en anglais ; seule l'entrée du menu qui y mène est traduite). Les mentions d'auteurs et de licences du jeu d'origine restent intactes et accessibles.
- Les métadonnées de la page (titre d'onglet « HexGL by BKcore », icône, partage social), l'analytics, le packaging et la correction des anomalies listées dans `docs/architecture.md`.
- Le support mobile (H1) et l'optimisation du poids du logo (1,1 Mo).
- Le comportement en zoom ou plein écran du navigateur et toute amélioration d'accessibilité du menu (clavier, lecteur d'écran) au-delà de l'existant.
- Les déclinaisons du logo (vectoriel, monochrome, icône, horizontale), les nouveaux visuels ou photographies.
- Les mises à jour de bibliothèques (Three.js, etc.).
- Le contenu événementiel (date, lieu, programmation).

## 8. Critères d'acceptation

1. **Logo** : à l'ouverture, le logo Vendretigre est affiché sans déformation (rapport d'aspect identique à l'original) sur fond sombre ; le titre HexGL d'origine n'apparaît plus.
2. **Nom** : le texte « Vendretigre » est présent dans le contenu de la page ; si le logo est retiré, il devient visible sur l'écran d'accueil.
3. **Message** : le texte « C'est bientôt vendredi ! » est affiché exactement ainsi, lisible, sur l'écran d'accueil.
4. **Couleurs** : les couleurs calculées des textes, fonds, boutons et états de survol de l'écran d'accueil appartiennent à la palette de la charte ; les dégradés, lueurs et transparences n'utilisent que ces couleurs ou du noir. Le bleu `#4190bb`, l'orange `#f66439` et le blanc ou fond clair d'origine sont absents de l'écran. Sur la capture, la base est sombre et aucune couleur froide ne domine.
5. **Contraste** (H5) : tout texte de l'écran d'accueil a un contraste d'au moins 4,5:1 avec son fond.
6. **Bouton principal** (H3) : l'entrée de démarrage est or tigre avec texte noir (l'ambre est réservé à son état d'action prioritaire) et se distingue des autres entrées par son style et sa taille, pas seulement par sa couleur.
7. **Français** : aucun texte anglais visible sur l'écran d'accueil, y compris après chaque clic sur les entrées du menu et dans le message d'erreur WebGL.
8. **Menu** : chaque fonction listée en EF-6 fonctionne comme avant.
9. **Gameplay inchangé** : la revue du diff ne montre aucune modification du code de jeu en dehors de l'écran d'accueil ; la suite QUnit existante passe ; le parcours manuel aide → chargement → compte à rebours → course → fin se déroule comme avant.
10. **Lisibilité aux tailles d'écran** : à 1920×1080, 1280×720 et 1024×768, logo, message et menu sont entièrement visibles, sans chevauchement ni déformation du logo.
11. **Espace autour du logo** : sur la capture à 1280×720, l'espace libre autour de la partie visible du logo est au moins égal à la hauteur des lettres du nom dans le logo.
12. **Repli logo** : si le fichier du logo est indisponible, le nom en texte et le menu sont visibles et utilisables.
13. **Capture de référence** : la capture de l'écran d'accueil est régénérée et montre l'identité Vendretigre (la capture d'origine est attendue différente). La capture du jeu en cours est comparée visuellement à la référence et sert d'indication, sans constituer à elle seule un critère de réussite.
