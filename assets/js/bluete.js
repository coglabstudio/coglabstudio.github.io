/* Studio-Seite Project Poppy Games: die wandernde Mohnblüte.
   Eigenes Skript ohne fremde Bibliotheken. Es lädt nichts nach, setzt keine Cookies und
   speichert nichts. Es bewegt nur Dinge auf der Seite:
   - die große Blüte wandert beim Scrollen von Platz zu Platz (Elemente .bluete-platz),
     dreht ihre Blätter und schließt sie im Flug ein wenig; die Mitte mit dem Steuerkreuz
     dreht nie mit;
   - lose Blütenblätter ziehen in verschiedenen Tiefen vorbei;
   - Laufband und Riesenwörter ziehen zur Seite, die Spielbilder verschieben sich leicht;
   - Abschnitte gleiten beim ersten Erscheinen herein.
   Wo der Browser es kann (Scroll-Zeitleiste), rechnet das Skript die Bahnen einmal aus und
   übergibt sie dem Browser. Der bewegt dann alles im selben Takt wie das Scrollen, auch wenn
   die Seite gerade beschäftigt ist; so zittert nichts, auch nicht mit Touchpad. Sonst schiebt
   das Skript bei jedem Bild nach.
   Bei „weniger Bewegung“ im Gerät oder mit dem Schalter „Bewegung anhalten“ steht alles still
   und die Blüte bleibt oben auf der Seite. */
(function () {
  'use strict';

  var html = document.documentElement;
  html.classList.add('js');
  /* Kam das Skript erst nach dem ersten Bild (langsames Netz)? Dann keinen Auftritt mehr abspielen,
     sonst verschwindet der schon sichtbare Inhalt und blendet neu ein. */
  if (window.performance && performance.getEntriesByType && performance.getEntriesByType('paint').length) {
    html.classList.add('ohne-auftritt');
  }

  var bluete = document.querySelector('.wanderbluete');
  var plaetze = [].slice.call(document.querySelectorAll('.bluete-platz'));
  if (!bluete || plaetze.length === 0 || !window.requestAnimationFrame) return;

  var GRUNDGROESSE = 640; /* Breite der Blüte vor dem Skalieren, wie in site.css */
  var DREHUNG = 0.12;     /* Grad je Pixel Scrollweg */
  var BAND_TEMPO = 0.45;  /* Pixel Laufband je Pixel Scrollweg */

  var schalter = document.getElementById('bewegung-aus');
  var ruhigWunsch = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* dieselben Grenzen wie in site.css: dort blasst die Blüte im Flug ab */
  var bisMittel = window.matchMedia ? window.matchMedia('(max-width: 1099px)') : { matches: false };
  var bisSchmal = window.matchMedia ? window.matchMedia('(max-width: 899px)') : { matches: false };
  var flocken = [].slice.call(document.querySelectorAll('.flocke'));
  var woerter = [].slice.call(document.querySelectorAll('[data-zug]'));
  var ebenen = [].slice.call(document.querySelectorAll('[data-tiefe]'));
  var band = document.querySelector('.band-lauf');
  var bandTeil = document.querySelector('.band-teil');
  var erscheinende = [].slice.call(document.querySelectorAll('.erscheint'));

  var anker = [];
  var wortDaten = [];
  var ebenenDaten = [];
  var flockenDaten = [];
  var vh = 0;
  var oben = 0;           /* scroll-padding-top: so weit unter der Fensterkante landen Menü-Anker */
  var basisX = 0, basisY = 0;
  var vw = 0;
  var maxScroll = 0;
  var bandBreite = 0;
  var geplant = false;
  var bewegt = false;
  var beobachter = null;

  /* Bahnen über die Scroll-Zeitleiste des Browsers */
  var zeitleisteDa = typeof window.ScrollTimeline === 'function' && typeof Element.prototype.animate === 'function';
  var bahnen = [];        /* laufende Animationen */
  var bahnAktiv = false;  /* true: der Browser bewegt Blüte, Blätter, Band, Wörter und Bilder */
  var bahnKennung = '';   /* Maße, für die die Bahnen gelten; gleich geblieben heißt: nichts neu bauen */
  var messenGeplant = false;

  function darfBewegen() {
    return !ruhigWunsch.matches && !(schalter && schalter.checked);
  }

  function scrollY() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function begrenzen(w, min, max) {
    return w < min ? min : (w > max ? max : w);
  }

  /* weicher Übergang 0 bis 1 */
  function glatt(t) {
    return t * t * (3 - 2 * t);
  }

  /* Mitte eines Elements im Dokument, ohne Verschiebungen durch Übergänge (die Karte gleitet herein) */
  function dokMitte(el) {
    var y = el.offsetHeight / 2;
    for (var e = el; e; e = e.offsetParent) y += e.offsetTop;
    return y;
  }

  function messen() {
    var sy = scrollY();
    vh = document.documentElement.clientHeight; /* fest, auch wenn die Adressleiste ein- und ausfährt */
    vw = document.documentElement.clientWidth;
    maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    oben = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;

    anker = plaetze.map(function (p) {
      var r = p.getBoundingClientRect();
      var mitteY = r.top + sy + r.height / 2;
      var abschnitt = p.closest('section');
      var ankerZiel = abschnitt ? abschnitt.getBoundingClientRect().top + sy - oben : 0;
      return {
        x: r.left + r.width / 2,
        y: mitteY,
        top: r.top + sy,
        ziel: ankerZiel,
        d: r.width,
        /* Scrollstand, an dem die Blüte an diesem Platz ruht: der Platz steht mitten im Fenster,
           aber nie früher als dort, wo der Menü-Anker des Abschnitts hinspringt */
        s: begrenzen(Math.max(mitteY - vh / 2, ankerZiel), 0, maxScroll),
        auf: parseFloat(p.getAttribute('data-auf')) || 1
      };
    });
    /* Plätze, die am Seitenende zusammenfallen, rückwärts mit Abstand verteilen (sehr hohe Fenster) */
    var luecke = Math.min(160, vh * 0.2);
    for (var i = anker.length - 2; i >= 1; i--) {
      /* nie vor ein erreichbares Anker-Ziel schieben, sonst landet der Menüsprung im Flug */
      var boden = anker[i].ziel < maxScroll ? Math.max(0, anker[i].ziel) : 0;
      if (anker[i].s > anker[i + 1].s - luecke) {
        var neu = anker[i + 1].s - luecke;
        /* das Anker-Ziel nur halten, wenn danach noch ein echter Flug bleibt (kein Sprung) */
        if (boden > neu && anker[i + 1].s - boden >= luecke * 0.6) neu = boden;
        anker[i].s = neu;
      }
    }
    for (var j = 1; j < anker.length; j++) {
      if (anker[j].s <= anker[j - 1].s) anker[j].s = anker[j - 1].s + 1;
    }

    wortDaten = woerter.map(function (w) {
      var r = w.parentElement.getBoundingClientRect();
      return { el: w, mitte: r.top + sy + r.height / 2, f: parseFloat(w.getAttribute('data-zug')) || 0 };
    });

    ebenenDaten = ebenen.map(function (e) {
      return { el: e, mitte: dokMitte(e.parentElement), f: parseFloat(e.getAttribute('data-tiefe')) || 0 };
    });

    flockenDaten = flocken.map(function (f) {
      var st = getComputedStyle(f);
      return {
        el: f,
        x: (parseFloat(st.getPropertyValue('--fx')) || 0) / 100,
        y: (parseFloat(st.getPropertyValue('--fy')) || 0) / 100,
        t: parseFloat(st.getPropertyValue('--ft')) || 0.3,
        d: parseFloat(st.getPropertyValue('--fd')) || 0
      };
    });

    bandBreite = bandTeil ? bandTeil.getBoundingClientRect().width : 0;
    /* Bezugspunkt: die Blüte liegt im Dokument und scrollt mit der Seite */
    var bezug = (bluete.offsetParent || document.body).getBoundingClientRect();
    basisX = bezug.left;
    basisY = bezug.top + sy;
  }

  /* ---------- Wo steht was bei Scrollstand sy? (reine Rechnung, ändert nichts) ---------- */

  function bluetenLage(sy) {
    /* zwischen welchen beiden Plätzen sind wir? */
    var i = 0;
    while (i < anker.length - 1 && sy >= anker[i + 1].s) i++;
    var a = anker[i];
    var b = anker[Math.min(i + 1, anker.length - 1)];
    var u = 0;
    var bleibenA = 0;
    /* Abstand, auf dem die Blüte vor der Kopfzeile sanft abbremst (statt anzustoßen) */
    var polster = i > 0 ? Math.max(16, Math.min(a.d * 0.25, 60)) : 0;
    if (b !== a && sy > a.s) {
      var weg = b.s - a.s;
      /* so lange bleibt sie an ihrem Platz; beim Abflug nur so lange, bis der Platz kurz vor der
         Kopfzeile steht (dann bleibt Raum zum sanften Abbremsen) */
      bleibenA = Math.min(weg * 0.2, vh * 0.18, Math.max(0, a.top - a.s - oben - polster));
      var bleibenB = Math.min(weg * 0.2, vh * 0.18);
      u = glatt(begrenzen((sy - a.s - bleibenA) / Math.max(1, weg - bleibenA - bleibenB), 0, 1));
    }
    var flug = Math.sin(Math.PI * u);
    var d = a.d + (b.d - a.d) * u;
    var x = a.x + (b.x - a.x) * u - basisX;
    /* nach den Plätzen in den Abschnitten im Flug nie unter die Kopfzeile: Mitte mindestens eine
       halbe Blüte unter ihr (im ersten Flug liegt die Blüte ohnehin tiefer, dort zieht Text über sie) */
    var yFenster = a.y + (b.y - a.y) * u - sy;
    if (i > 0 && u > 0 && u < 1) {
      /* nie tiefer drücken als ein Polster über der Lage beim Abflug (niedrige Fenster) */
      var boden2 = Math.min(oben, a.top - a.s - bleibenA - polster) + d / 2;
      /* weich begrenzen: ab einem Polster über dem Boden bremst die Blüte stetig ab und berührt
         ihn nie; so gibt es keinen Knick in der Bewegung */
      var ueber = yFenster - boden2;
      if (ueber < polster) yFenster = boden2 + polster * Math.exp((ueber - polster) / polster);
    }
    /* nach dem letzten Platz unter der Kopfzeile ausblenden statt zerschneiden */
    var unterKopf = (i === anker.length - 1) ? (oben - 12 - (yFenster - d / 2)) / d : 0;
    return {
      i: i,
      x: x,
      y: yFenster + sy - basisY,
      s: d / GRUNDGROESSE,
      auf: (a.auf + (b.auf - a.auf) * u) * (1 - 0.32 * flug),
      flug: flug,
      /* Auf schmalen Bildschirmen zieht die Blüte im ersten Flug hinter freiem Text vorbei und blasst
         dort stark ab; danach fliegt sie hinter Karten, deren Fläche den Text schützt. */
      blass: i === 0 ? 0.85 : 0.5,
      /* 900 bis 1099 px: nur im Flug Spiele → Kanäle liegt Text über der Blüte */
      blassBreit: i === 1 ? 0.85 : 0,
      weg: begrenzen((unterKopf - 0.25) / 0.25, 0, 1)
    };
  }

  /* dieselbe Rechnung wie die Deckkraft-Regeln in site.css */
  function bluetenDeckkraft(l) {
    var bleibt = 1 - l.weg;
    if (bisSchmal.matches) return (1 - l.blass * l.flug) * bleibt;
    if (bisMittel.matches) return (1 - l.blassBreit * l.flug) * bleibt;
    return bleibt;
  }

  function flockenLage(f, k, sy) {
    var spanne = vh + 160;
    return {
      x: f.x * vw + Math.sin((sy * f.t + k * 300) / 260) * 24,
      y: ((f.y * spanne - sy * f.t) % spanne + spanne) % spanne - 80,
      r: f.d + sy * f.t * 0.35
    };
  }

  function wortVersatz(wd, sy) {
    return (wd.mitte - (sy + vh / 2)) * wd.f;
  }

  /* Bilder in der FlowLogic-Karte: leichte Tiefe, höchstens 48 px */
  function ebenenVersatz(ed, sy) {
    return begrenzen((ed.mitte - (sy + vh / 2)) * ed.f, -48, 48);
  }

  function bandVersatz(sy) {
    return (sy * BAND_TEMPO) % bandBreite;
  }

  /* ---------- Bild für Bild nachschieben (wenn der Browser keine Scroll-Zeitleiste kennt) ---------- */

  function zeichnen() {
    geplant = false;
    if (!bewegt) return;
    var sy = scrollY();
    var st = bluete.style;
    var l = bluetenLage(sy);

    /* Diese beiden ändern nur das Innere der Blüte; sie laufen immer über das Skript */
    st.setProperty('--auf', l.auf.toFixed(3));
    st.setProperty('--dreh', (sy * DREHUNG).toFixed(2) + 'deg');
    if (bahnAktiv) return;

    st.setProperty('--x', l.x.toFixed(1) + 'px');
    st.setProperty('--y', l.y.toFixed(1) + 'px');
    st.setProperty('--s', l.s.toFixed(4));
    st.setProperty('--flug', l.flug.toFixed(3));
    st.setProperty('--blass', String(l.blass));
    st.setProperty('--blass-breit', String(l.blassBreit));
    st.setProperty('--weg', l.weg.toFixed(3));

    /* lose Blätter: je größer t, desto näher und schneller */
    for (var k = 0; k < flockenDaten.length; k++) {
      var fl = flockenLage(flockenDaten[k], k, sy);
      flockenDaten[k].el.style.transform = flockenTransform(fl);
    }

    for (var w = 0; w < wortDaten.length; w++) {
      wortDaten[w].el.style.transform = 'translate3d(' + wortVersatz(wortDaten[w], sy).toFixed(1) + 'px,0,0)';
    }

    for (var e = 0; e < ebenenDaten.length; e++) {
      ebenenDaten[e].el.style.transform = 'translate3d(0,' + ebenenVersatz(ebenenDaten[e], sy).toFixed(1) + 'px,0)';
    }

    if (band && bandBreite > 0) {
      band.style.transform = 'translate3d(' + (-bandVersatz(sy)).toFixed(1) + 'px,0,0)';
    }
  }

  function flockenTransform(fl) {
    return 'translate3d(' + fl.x.toFixed(1) + 'px,' + fl.y.toFixed(1) + 'px,0) rotate(' + fl.r.toFixed(1) + 'deg)';
  }

  /* ---------- Bahnen für die Scroll-Zeitleiste ---------- */

  /* Tastet eine Größe über den Scrollweg ab und behält nur die Punkte, zwischen denen gerade
     Linien genügen (Abweichung höchstens toleranz). Sprungstellen (Wiederholung von vorn)
     bekommen zwei Punkte an derselben Stelle. werte(sy) gibt eine Liste von Zahlen. */
  function abtasten(werte, schritt, toleranz, spruenge) {
    var stellen = [];
    var sy;
    for (sy = 0; sy < maxScroll; sy += schritt) stellen.push(sy);
    (spruenge || []).forEach(function (p) {
      if (p > 0 && p < maxScroll) stellen.push(p - 0.001, p + 0.001);
    });
    stellen.push(maxScroll);
    stellen.sort(function (p, q) { return p - q; });

    var proben = stellen.map(function (p) { return { sy: p, v: werte(p) }; });
    var punkte = [proben[0]];
    var start = 0;
    function passt(von, bis) {
      var a = proben[von], b = proben[bis];
      var weite = b.sy - a.sy;
      for (var k = von + 1; k < bis; k++) {
        var t = weite > 0 ? (proben[k].sy - a.sy) / weite : 0;
        for (var n = 0; n < a.v.length; n++) {
          if (Math.abs(a.v[n] + (b.v[n] - a.v[n]) * t - proben[k].v[n]) > toleranz) return false;
        }
      }
      return true;
    }
    for (var j = 2; j < proben.length; j++) {
      /* über eine Sprungstelle hinweg nie verbinden */
      var sprung = proben[j].sy - proben[j - 1].sy < 0.01;
      if (sprung || !passt(start, j)) {
        punkte.push(proben[j - 1]);
        start = j - 1;
      }
    }
    if (proben.length > 1) punkte.push(proben[proben.length - 1]);
    return punkte;
  }

  function bahnStarten(el, punkte, bild) {
    var bilder = punkte.map(function (p) {
      var k = bild(p.v);
      k.offset = maxScroll > 0 ? begrenzen(p.sy / maxScroll, 0, 1) : 0;
      return k;
    });
    var a = el.animate(bilder, {
      timeline: new ScrollTimeline({ source: document.scrollingElement || html, axis: 'block' }),
      /* in Pixeln: fährt die Adressleiste ein, stimmt jede Lage trotzdem genau */
      rangeStart: '0px',
      rangeEnd: maxScroll + 'px',
      fill: 'both',
      easing: 'linear'
    });
    bahnen.push(a);
  }

  function bahnenStoppen() {
    bahnen.forEach(function (a) { a.cancel(); });
    bahnen = [];
  }

  function bahnenBauen() {
    var kennung = [maxScroll, vw, vh, oben, basisX, basisY, bandBreite, bisMittel.matches, bisSchmal.matches]
      .concat(anker.map(function (a) { return [a.x, a.y, a.top, a.d, a.s].join(','); }))
      .concat(wortDaten.map(function (w) { return w.mitte; }), ebenenDaten.map(function (e) { return e.mitte; }))
      .join('|');
    /* z. B. die Adressleiste am Handy fährt aus: Maße gleich, Bahnen bleiben */
    if (bahnAktiv && kennung === bahnKennung) return;
    bahnenStoppen();
    bahnAktiv = false;
    bahnKennung = '';
    if (!zeitleisteDa || maxScroll < 1) return;
    try {
      /* die Blüte: Lage, Größe und Deckkraft */
      bahnStarten(bluete, abtasten(function (sy) {
        var l = bluetenLage(sy);
        return [l.x, l.y, l.s * GRUNDGROESSE, bluetenDeckkraft(l) * 100];
      }, 1, 0.3), function (v) {
        return {
          transform: 'translate3d(' + v[0].toFixed(2) + 'px,' + v[1].toFixed(2) + 'px,0) translate(-50%,-50%) scale(' + (v[2] / GRUNDGROESSE).toFixed(5) + ')',
          opacity: begrenzen(v[3] / 100, 0, 1).toFixed(4)
        };
      });

      flockenDaten.forEach(function (f, k) {
        /* Stellen, an denen ein Blatt oben hinausläuft und unten neu beginnt */
        var spanne = vh + 160;
        var spruenge = [];
        for (var m = Math.floor((f.y * spanne - maxScroll * f.t) / spanne) - 1; m <= Math.ceil(f.y * spanne / spanne) + 1; m++) {
          spruenge.push((f.y * spanne - m * spanne) / f.t);
        }
        bahnStarten(f.el, abtasten(function (sy) {
          var fl = flockenLage(f, k, sy);
          return [fl.x, fl.y, fl.r];
        }, 4, 0.4, spruenge), function (v) {
          return { transform: flockenTransform({ x: v[0], y: v[1], r: v[2] }) };
        });
      });

      wortDaten.forEach(function (wd) {
        bahnStarten(wd.el, abtasten(function (sy) { return [wortVersatz(wd, sy)]; }, 8, 0.3), function (v) {
          return { transform: 'translate3d(' + v[0].toFixed(2) + 'px,0,0)' };
        });
      });

      ebenenDaten.forEach(function (ed) {
        bahnStarten(ed.el, abtasten(function (sy) { return [ebenenVersatz(ed, sy)]; }, 2, 0.3), function (v) {
          return { transform: 'translate3d(0,' + v[0].toFixed(2) + 'px,0)' };
        });
      });

      if (band && bandBreite > 0) {
        var spruenge = [];
        for (var n = 1; n * bandBreite / BAND_TEMPO < maxScroll; n++) spruenge.push(n * bandBreite / BAND_TEMPO);
        bahnStarten(band, abtasten(function (sy) { return [bandVersatz(sy)]; }, 8, 0.3, spruenge), function (v) {
          return { transform: 'translate3d(' + (-v[0]).toFixed(2) + 'px,0,0)' };
        });
      }
      bahnAktiv = true;
      bahnKennung = kennung;
      /* Stichprobe, sobald die Bahnen laufen: steht die Blüte wirklich dort, wo sie hingehört? */
      bahnPruefenSobaldBereit(bahnen[0]);
    } catch (fehler) {
      aufBildFuerBild();
    }
  }

  /* Browser kennt die Zeitleiste nur halb: dann wie früher Bild für Bild */
  function aufBildFuerBild() {
    bahnenStoppen();
    bahnAktiv = false;
    bahnKennung = '';
    zeitleisteDa = false;
    planen();
  }

  function bahnPruefenSobaldBereit(erste) {
    if (!erste.ready || !erste.ready.then) return;
    erste.ready.then(function () {
      window.requestAnimationFrame(function () {
        /* inzwischen neu gebaut? Dann prüft die neue Bahn selbst */
        if (bahnen[0] !== erste) return;
        if (erste.pending) bahnPruefenSobaldBereit(erste);
        else bahnPruefen();
      });
    }, function () {});
  }

  function bahnPruefen() {
    if (!bahnAktiv || !bewegt) return;
    var sy = scrollY();
    var l = bluetenLage(sy);
    var r = bluete.getBoundingClientRect();
    var fehler = Math.max(Math.abs(r.left + r.width / 2 - (l.x + basisX)), Math.abs(r.top + r.height / 2 - (l.y + basisY - sy)));
    if (fehler > 3) aufBildFuerBild();
  }

  function planen() {
    if (!geplant) {
      geplant = true;
      window.requestAnimationFrame(zeichnen);
    }
  }

  /* Größe, Schriften oder Bilder haben sich geändert: im nächsten Bild einmal neu messen,
     auch wenn mehrere Anlässe zusammenkommen */
  function neuMessen() {
    if (!bewegt || messenGeplant) return;
    messenGeplant = true;
    window.requestAnimationFrame(function () {
      messenGeplant = false;
      if (!bewegt) return;
      messen();
      bahnenBauen();
      zeichnen();
    });
  }

  function zuruecksetzen() {
    bahnenStoppen();
    bahnAktiv = false;
    bahnKennung = '';
    bluete.removeAttribute('style');
    flocken.forEach(function (f) { f.style.transform = ''; });
    woerter.forEach(function (w) { w.style.transform = ''; });
    ebenen.forEach(function (e) { e.style.transform = ''; });
    if (band) band.style.transform = '';
  }

  /* Abschnitte gleiten herein, sobald sie ins Bild kommen (nur einmal) */
  function erscheinenBeobachten() {
    if (!('IntersectionObserver' in window) || html.classList.contains('ohne-auftritt')) {
      erscheinende.forEach(function (e) { e.classList.add('da'); });
      return;
    }
    beobachter = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('da');
          beobachter.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    erscheinende.forEach(function (e) {
      if (!e.classList.contains('da')) beobachter.observe(e);
    });
  }

  function modus() {
    var soll = darfBewegen();
    if (soll === bewegt) return;
    bewegt = soll;
    html.classList.toggle('bewegt', bewegt);
    if (bewegt) {
      erscheinenBeobachten();
      messen();
      bahnenBauen();
      planen();
    } else {
      /* Wird die Bewegung später wieder eingeschaltet, nicht noch einmal auftreten */
      html.classList.add('ohne-auftritt');
      if (beobachter) beobachter.disconnect();
      erscheinende.forEach(function (e) { e.classList.add('da'); });
      zuruecksetzen();
    }
  }

  window.addEventListener('scroll', planen, { passive: true });
  window.addEventListener('resize', neuMessen);
  window.addEventListener('load', neuMessen);
  window.addEventListener('pageshow', neuMessen);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(neuMessen);
  if ('ResizeObserver' in window) new ResizeObserver(neuMessen).observe(document.body);
  if (schalter) schalter.addEventListener('change', modus);
  if (ruhigWunsch.addEventListener) ruhigWunsch.addEventListener('change', modus);
  else if (ruhigWunsch.addListener) ruhigWunsch.addListener(modus);

  modus();
})();
