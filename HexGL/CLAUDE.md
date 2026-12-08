# HexGL — notes pour Claude

Jeu de course WebGL statique (JS global, pas de build, pas de `package.json`). Voir `docs/architecture.md` pour l'état de l'architecture.

## Tests (QUnit, sans Node.js)
- Windows : `cmd //c "formation\tests\ci-chrome.bat"` (depuis `HexGL/`) ou `formation\tests\ci-chrome.bat` sous CMD/PowerShell.
- Linux : `bash HexGL/formation/tests/ci-chrome.sh` depuis la racine du dépôt.
- Codes de sortie : `0` réussi, `1` échec (détails dans `formation/tests/rapport_erreur.html`, ignoré par git), `2` exécution impossible.
- Manuel : ouvrir `formation/tests/index.html` dans un navigateur.
- Tests dans `formation/tests/browser-tests.js` ; scripts testés chargés dans `formation/tests/index.html` (`Utils.js`, `Timer.js`, `HexGL.js`). Tout nouveau script à tester doit y être ajouté.
- Le statut « pass » exige au moins 4 tests (`browser-tests.js`).

## Captures de référence
- `formation/tests/captures/reference-ecran-accueil.png` (menu) et `reference-jeu-en-cours.png` (jeu en cours), 1280x720, Chrome headless, `?quality=0`.
- Elles montrent le branding d'origine HexGL ; elles sont attendues différentes après la personnalisation Vendretigre (logo, couleurs, textes).
- Régénération : skill `/run-hexgl` (`node .claude/skills/run-hexgl/driver.mjs start`, `smoke <dossier>`, `stop`, depuis `HexGL/`).

## Contraintes du projet
- Pas de nouveau framework de test, pas de `npm test`, pas de dépendances.
- Les tests ne doivent pas figer logo, couleurs, textes ou branding (modifiés plus tard).
