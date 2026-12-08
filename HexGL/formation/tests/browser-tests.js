/* Tests du code existant HexGL, sans Node.js. QUnit est chargé localement. */
(function () {
  "use strict";
  if (typeof QUnit === "undefined") {
    document.documentElement.dataset.testStatus = "fail";
    document.documentElement.dataset.testCount = "0";
    document.documentElement.dataset.testFailures = "1";
    document.body.insertAdjacentHTML("afterbegin", "<p style='color:red'>QUnit introuvable : vérifiez le fichier vendor/qunit-2.26.0.js</p>");
    return;
  }

  // Compatible avec le script Chrome headless existant : état mesurable dans le DOM.
  QUnit.done(function (result) {
    const count = result.total;
    const failed = result.failed;
    const root = document.documentElement;
    root.setAttribute("data-test-count", String(count));
    root.setAttribute("data-test-failures", String(failed));
    root.setAttribute("data-test-status", failed === 0 && count >= 4 ? "pass" : "fail");
    let summary = document.getElementById("summary");
    if (!summary) {
      summary = document.createElement("p");
      summary.id = "summary";
      document.body.appendChild(summary);
    }
    summary.textContent = count + " test(s) : " + (count - failed) + " réussi(s), " + failed + " échec(s).";
  });

  const U = window.bkcore && window.bkcore.Utils;
  QUnit.module("HexGL — bkcore.Utils", function () {
    QUnit.test("updateClass ajoute une classe", function (assert) {
      assert.ok(U, "Utils.js chargé");
      const e = document.createElement("div");
      e.id = "test-hexgl-add";
      document.getElementById("qunit-fixture").appendChild(e);
      U.updateClass(e.id, "active", true);
      assert.true(e.classList.contains("active"));
    });
    QUnit.test("updateClass supprime une classe", function (assert) {
      assert.ok(U, "Utils.js chargé");
      const e = document.createElement("div");
      e.id = "test-hexgl-remove";
      e.className = "active";
      document.getElementById("qunit-fixture").appendChild(e);
      U.updateClass(e.id, "active", false);
      assert.false(e.classList.contains("active"));
    });
    QUnit.test("getOffsetTop additionne les décalages parent/enfant", function (assert) {
      const parent = {
        offsetTop: 37,
        offsetParent: null
      };
      const enfant = {
        offsetTop: 13,
        offsetParent: parent
      };
      assert.strictEqual(U.getOffsetTop(enfant), 50);
    });
    QUnit.test("getURLParameter lit les paramètres d'URL", function (assert) {
      assert.ok(U, "Utils.js chargé");
      U.URLParameters = null;
      const url = new URL(window.location.href);
      url.searchParams.set("hexgl_poc", "ok");
      // Le lanceur fournit hexgl_poc=ok ; en ouverture directe, on teste l'absence ou la présence.
      const expected = window.location.search.includes("hexgl_poc=ok") ? "ok" : null;
      assert.strictEqual(U.getURLParameter("hexgl_poc"), expected);
    });
    QUnit.test("updateClass ignore un identifiant inexistant sans erreur", function (assert) {
      assert.ok(U, "Utils.js chargé");
      assert.strictEqual(U.updateClass("id-qui-n-existe-pas", "active", true), undefined);
    });
    QUnit.test("isTouchDevice détecte la présence de ontouchstart", function (assert) {
      assert.ok(U, "Utils.js chargé");
      const avait = "ontouchstart" in window;
      const ancienne = window.ontouchstart;
      try {
        window.ontouchstart = null;
        assert.true(U.isTouchDevice());
      } finally {
        if (avait) { window.ontouchstart = ancienne; } else { delete window.ontouchstart; }
      }
    });
  });

  const T = window.bkcore && window.bkcore.Timer;
  QUnit.module("HexGL — bkcore.Timer", function () {
    QUnit.test("zfill complète avec des zéros sans tronquer", function (assert) {
      assert.ok(T, "Timer.js chargé");
      assert.strictEqual(T.zfill(7, 2), "07");
      assert.strictEqual(T.zfill(42, 2), "42");
      assert.strictEqual(T.zfill(123, 2), "123");
      assert.strictEqual(T.zfill(0, 4), "0000");
    });
    QUnit.test("msToTime découpe les millisecondes en h/m/s/ms", function (assert) {
      assert.ok(T, "Timer.js chargé");
      // 1 h 02 min 03 s 456 ms
      const t = T.msToTime(3600000 + 2 * 60000 + 3000 + 456);
      assert.deepEqual([t.h, t.m, t.s, t.ms], [1, 2, 3, 456]);
      const zero = T.msToTime(0);
      assert.deepEqual([zero.h, zero.m, zero.s, zero.ms], [0, 0, 0, 0]);
    });
    QUnit.test("msToTimeString renvoie des chaînes avec zéros de tête (h, m, s)", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const t = T.msToTimeString(61000 + 5);
      assert.strictEqual(t.h, "00");
      assert.strictEqual(t.m, "01");
      assert.strictEqual(t.s, "01");
      assert.strictEqual(typeof t.ms, "string");
    });
    QUnit.test("un Timer neuf est inactif et à zéro", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const timer = new T();
      assert.false(timer.active);
      assert.strictEqual(timer.time.elapsed, 0);
      timer.update();
      assert.strictEqual(timer.time.elapsed, 0, "update sans start ne fait rien");
    });
    QUnit.test("start / update / pause calculent le temps écoulé (horloge simulée)", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const RealDate = window.Date;
      let now = 1000;
      window.Date = function () { return { getTime: function () { return now; } }; };
      try {
        const timer = new T();
        timer.start();
        assert.true(timer.active);
        now = 1250;
        timer.update();
        assert.strictEqual(timer.time.elapsed, 250);
        assert.strictEqual(timer.time.delta, 250);
        timer.pause(true);
        now = 5000;
        timer.update();
        assert.strictEqual(timer.time.elapsed, 250, "en pause, le temps n'avance pas");
        timer.pause(false);
        now = 5100;
        timer.update();
        assert.strictEqual(timer.time.elapsed, 4100);
        assert.deepEqual(
          [timer.getElapsedTime().s, timer.getElapsedTime().ms],
          [4, 100]
        );
      } finally {
        window.Date = RealDate;
      }
    });
  });

  const HexGL = window.bkcore && window.bkcore.hexgl && window.bkcore.hexgl.HexGL;
  QUnit.module("HexGL — réglages de difficulté (tweakShipControls)", function () {
    // Appelé sur un faux contexte : aucun rendu WebGL, aucune création de renderer.
    function appliquer(difficulty, godmode) {
      const ctx = { difficulty: difficulty, godmode: godmode, components: { shipControls: {} } };
      HexGL.prototype.tweakShipControls.call(ctx);
      return ctx.components.shipControls;
    }
    QUnit.test("la difficulté 1 est plus rapide que la difficulté 0 et les deux ont des dégâts de bouclier > 0", function (assert) {
      assert.ok(HexGL, "HexGL.js chargé");
      const facile = appliquer(0, false);
      const dur = appliquer(1, false);
      assert.true(dur.maxSpeed > facile.maxSpeed);
      assert.true(dur.thrust > facile.thrust);
      assert.true(facile.shieldDamage > 0 && dur.shieldDamage > 0);
    });
    QUnit.test("boosterSpeed vaut une fraction de maxSpeed selon la difficulté", function (assert) {
      assert.ok(HexGL, "HexGL.js chargé");
      const facile = appliquer(0, false);
      const dur = appliquer(1, false);
      assert.true(Math.abs(facile.boosterSpeed - facile.maxSpeed * 0.5) < 1e-9);
      assert.true(Math.abs(dur.boosterSpeed - dur.maxSpeed * 0.35) < 1e-9);
    });
    QUnit.test("godmode supprime les dégâts de bouclier", function (assert) {
      assert.ok(HexGL, "HexGL.js chargé");
      assert.strictEqual(appliquer(0, true).shieldDamage, 0);
      assert.strictEqual(appliquer(1, true).shieldDamage, 0);
      assert.true(appliquer(0, false).shieldDamage > 0);
    });
  });
})();
