/* Studio-Seite Project Poppy Games: die wandernde Mohnblüte.
   Eigenes Skript ohne fremde Bibliotheken. Es lädt nichts nach, setzt keine Cookies und
   speichert nichts. Es bewegt nur Dinge auf der Seite:
   - die große Blüte wandert beim Scrollen von Platz zu Platz (Elemente .bluete-platz),
     dreht ihre Blätter und schließt sie im Flug ein wenig; die Mitte mit dem Steuerkreuz
     dreht nie mit;
   - lose Blütenblätter ziehen in verschiedenen Tiefen vorbei;
   - Laufband und Riesenwörter ziehen zur Seite, die Spielbilder verschieben sich leicht;
   - Abschnitte gleiten beim ersten Erscheinen herein.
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
  var bandBreite = 0;
  var geplant = false;
  var bewegt = false;
  var beobachter = null;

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

  function messen() {
    var sy = scrollY();
    vh = document.documentElement.clientHeight; /* fest, auch wenn die Adressleiste ein- und ausfährt */
    vw = document.documentElement.clientWidth;
    var maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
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
      var r = e.parentElement.getBoundingClientRect();
      return { el: e, mitte: r.top + sy + r.height / 2, f: parseFloat(e.getAttribute('data-tiefe')) || 0 };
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

  function zeichnen() {
    geplant = false;
    if (!bewegt) return;
    var sy = scrollY();

    /* zwischen welchen beiden Plätzen sind wir? */
    var i = 0;
    while (i < anker.length - 1 && sy >= anker[i + 1].s) i++;
    var a = anker[i];
    var b = anker[Math.min(i + 1, anker.length - 1)];
    var u = 0;
    var bleibenA = 0;
    if (b !== a && sy > a.s) {
      var weg = b.s - a.s;
      /* so lange bleibt sie an ihrem Platz; beim Abflug nur so lange, bis der Platz die Kopfzeile erreicht */
      bleibenA = Math.min(weg * 0.2, vh * 0.18, Math.max(0, a.top - a.s - oben));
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
      /* nie tiefer drücken, als die Blüte beim Abflug stand (niedrige Fenster) */
      var boden2 = Math.min(oben, a.top - a.s - bleibenA) + d / 2;
      if (yFenster < boden2) yFenster = boden2;
    }
    var y = yFenster + sy - basisY;
    var auf = (a.auf + (b.auf - a.auf) * u) * (1 - 0.32 * flug);

    var st = bluete.style;
    st.setProperty('--x', x.toFixed(1) + 'px');
    st.setProperty('--y', y.toFixed(1) + 'px');
    st.setProperty('--s', (d / GRUNDGROESSE).toFixed(4));
    st.setProperty('--auf', auf.toFixed(3));
    st.setProperty('--flug', flug.toFixed(3));
    /* Auf schmalen Bildschirmen zieht die Blüte im ersten Flug hinter freiem Text vorbei und blasst
       dort stark ab; danach fliegt sie hinter Karten, deren Fläche den Text schützt. */
    st.setProperty('--blass', i === 0 ? '0.85' : '0.5');
    /* 900 bis 1099 px: nur im Flug Spiele → Kanäle liegt Text über der Blüte */
    st.setProperty('--blass-breit', i === 1 ? '0.85' : '0');
    /* nach dem letzten Platz unter der Kopfzeile ausblenden statt zerschneiden */
    var unterKopf = (i === anker.length - 1) ? (oben - 12 - (yFenster - d / 2)) / d : 0;
    st.setProperty('--weg', begrenzen((unterKopf - 0.25) / 0.25, 0, 1).toFixed(3));
    st.setProperty('--dreh', (sy * DREHUNG).toFixed(2) + 'deg');

    /* lose Blätter: je größer t, desto näher und schneller */
    var spanne = vh + 160;
    for (var k = 0; k < flockenDaten.length; k++) {
      var f = flockenDaten[k];
      var fy = ((f.y * spanne - sy * f.t) % spanne + spanne) % spanne - 80;
      var fx = f.x * vw + Math.sin((sy * f.t + k * 300) / 260) * 24;
      f.el.style.transform = 'translate3d(' + fx.toFixed(1) + 'px,' + fy.toFixed(1) + 'px,0) rotate(' + (f.d + sy * f.t * 0.35).toFixed(1) + 'deg)';
    }

    for (var w = 0; w < wortDaten.length; w++) {
      var wd = wortDaten[w];
      var dx = (wd.mitte - (sy + vh / 2)) * wd.f;
      wd.el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,0,0)';
    }

    /* Bilder in der FlowLogic-Karte: leichte Tiefe, höchstens 48 px */
    for (var e = 0; e < ebenenDaten.length; e++) {
      var ed = ebenenDaten[e];
      var ey = begrenzen((ed.mitte - (sy + vh / 2)) * ed.f, -48, 48);
      ed.el.style.transform = 'translate3d(0,' + ey.toFixed(1) + 'px,0)';
    }

    if (band && bandBreite > 0) {
      var bx = (sy * BAND_TEMPO) % bandBreite;
      band.style.transform = 'translate3d(' + (-bx).toFixed(1) + 'px,0,0)';
    }
  }

  function planen() {
    if (!geplant) {
      geplant = true;
      window.requestAnimationFrame(zeichnen);
    }
  }

  function neuMessen() {
    if (!bewegt) return;
    messen();
    planen();
  }

  function zuruecksetzen() {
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
