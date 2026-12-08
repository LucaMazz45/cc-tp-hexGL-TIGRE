/*
 * Branding de l'ecran d'accueil (Vendretigre) : SEUL point de configuration.
 * Nom, message, logo, palette et libelles du menu se modifient ici et nulle part ailleurs.
 *
 * Script global sans module ni build (comme le reste du depot). Charge en <head>
 * pour poser la palette avant le premier affichage.
 *
 * Ordre des listes de valeurs : il doit rester celui de launch.js (indices du menu).
 */
(function (global) {
  "use strict";

  var HEXGL_BRANDING = {
    name: "Vendretigre",
    welcomeMessage: "C'est bientôt vendredi !",

    logo: {
      src: "css/logo-vendretigre.png",
      alt: "Vendretigre"
    },

    palette: {
      noirProfond: "#080706",
      charbon: "#17120D",
      orTigre: "#D99020",
      ambre: "#FFAE24",
      ivoire: "#F3E9D7",
      bronze: "#A99B86"
    },

    menu: {
      start: "Démarrer",
      credits: "Crédits",
      options: {
        controlType: {
          prefix: "Commandes : ",
          values: ["Clavier", "Tactile", "Leap Motion", "Manette"]
        },
        quality: {
          prefix: "Qualité : ",
          values: ["Basse", "Moyenne", "Haute", "Très haute"]
        },
        hud: {
          prefix: "HUD : ",
          values: ["Désactivé", "Activé"]
        },
        godmode: {
          prefix: "Mode dieu : ",
          values: ["Désactivé", "Activé"]
        }
      }
    },

    errors: {
      webgl: "WebGL non pris en charge !"
    },

    // Identifiants des elements de l'accueil et classe de repli (le CSS les exploitera a l'etape suivante).
    ids: {
      title: "title",
      name: "brand-name",
      welcome: "brand-welcome",
      start: "start",
      credits: "s-credits"
    },
    fallbackClass: "brand-name-fallback"
  };

  function kebab(cle) {
    return cle.replace(/([A-Z])/g, function (m) { return "-" + m.toLowerCase(); });
  }

  // Pose la palette en variables CSS --brand-<nom-en-kebab> sur l'element racine.
  HEXGL_BRANDING.applyPalette = function (root) {
    var cible = root || global.document.documentElement;
    var palette = HEXGL_BRANDING.palette;
    for (var cle in palette) {
      if (Object.prototype.hasOwnProperty.call(palette, cle)) {
        cible.style.setProperty("--brand-" + kebab(cle), palette[cle]);
      }
    }
  };

  function setText(doc, id, texte) {
    var e = doc.getElementById(id);
    if (e) { e.textContent = texte; }
    return e;
  }

  // Remplit les textes statiques de l'accueil et branche le logo.
  // Si le logo ne se charge pas, la classe de repli est posee sur l'element du nom.
  // options.logoSrc (facultatif) remplace le chemin du logo, pour les tests.
  HEXGL_BRANDING.applyContent = function (doc, options) {
    var B = HEXGL_BRANDING;
    var d = doc || global.document;
    var src = (options && options.logoSrc) || B.logo.src;

    var nom = setText(d, B.ids.name, B.name);
    setText(d, B.ids.welcome, B.welcomeMessage);
    setText(d, B.ids.start, B.menu.start);
    setText(d, B.ids.credits, B.menu.credits);

    var titre = d.getElementById(B.ids.title);
    if (titre) {
      titre.style.backgroundImage = 'url("' + src + '")';
      titre.setAttribute("title", B.logo.alt);
    }

    var sonde = new global.Image();
    sonde.onerror = function () {
      if (nom) { nom.className = (nom.className ? nom.className + " " : "") + B.fallbackClass; }
    };
    sonde.src = src;
  };

  global.HEXGL_BRANDING = HEXGL_BRANDING;
  HEXGL_BRANDING.applyPalette();
})(window);
