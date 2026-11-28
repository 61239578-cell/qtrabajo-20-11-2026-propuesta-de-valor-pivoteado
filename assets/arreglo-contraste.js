/* Smart Fit Cusco · Arreglo automático de contraste en botones
   Mide el color de fondo y el de la letra que el navegador realmente muestra.
   Si la letra no se lee, le pone azul marino o blanco (el que mejor contraste dé).
   Funciona sin importar qué CSS esté mandando, porque escribe el color directo en el botón. */
(function () {
  "use strict";

  var NAVY = { r: 20, g: 36, b: 58, a: 1 };
  var BLANCO = { r: 255, g: 255, b: 255, a: 1 };

  // Qué elementos revisar (botones, filtros, enlaces tipo botón)
  var SELECTOR = ".btn, .chip, .opt, .sc, .up, .of-cta";
  // No tocar el chat del asistente (ya tiene sus propios colores)
  var IGNORAR = "#ia-box, #ia-btn";
  // Contenedores que sabemos que son oscuros (portada con foto, banners, pie)
  var OSCUROS = ".hero, [class*='hero'], .ban, .of-wrap, footer, [class*='slide']";

  function parse(c) {
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec(c || "");
    if (!m) return null;
    var a = 1;
    if (m[4] !== undefined) a = m[4].indexOf("%") > -1 ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a: a };
  }

  function lum(c) {
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }

  function ratio(a, b) {
    var l1 = lum(a), l2 = lum(b);
    if (l1 < l2) { var t = l1; l1 = l2; l2 = t; }
    return (l1 + 0.05) / (l2 + 0.05);
  }

  function mezcla(c, base) {
    return {
      r: c.r * c.a + base.r * (1 - c.a),
      g: c.g * c.a + base.g * (1 - c.a),
      b: c.b * c.a + base.b * (1 - c.a),
      a: 1
    };
  }

  // Color que hay DETRÁS del botón (el primer fondo sólido hacia arriba)
  function fondoDetras(el) {
    var p = el.parentElement;
    while (p) {
      if (p.matches && p.matches(OSCUROS)) return NAVY;
      var s = getComputedStyle(p);
      var pc = parse(s.backgroundColor);
      if (pc && pc.a >= 0.95) return pc;
      if (s.backgroundImage && s.backgroundImage !== "none") return NAVY;
      p = p.parentElement;
    }
    return BLANCO;
  }

  // Fondo que realmente ve la persona en este botón
  function fondoEfectivo(el, cs) {
    var c = parse(cs.backgroundColor);
    var detras = fondoDetras(el);
    if (!c || c.a < 0.1) return detras;
    if (c.a >= 0.5) return { r: c.r, g: c.g, b: c.b, a: 1 };
    return mezcla(c, detras);
  }

  function mejorTexto(bg) {
    return ratio(bg, NAVY) >= ratio(bg, BLANCO) ? "#14243a" : "#ffffff";
  }

  function pintar(el, color) {
    el.style.setProperty("color", color, "important");
    el.style.setProperty("-webkit-text-fill-color", color, "important");
  }

  function arreglar(el) {
    if (el.closest(IGNORAR) || el.disabled) return;
    var cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return;

    var bg = fondoEfectivo(el, cs);
    var fg = parse(cs.color);
    var fill = parse(cs.webkitTextFillColor);

    var malo = false;
    if (fg && ratio(bg, mezcla(fg, bg)) < 4.5) malo = true;
    if (fill && (fill.a < 0.5 || ratio(bg, mezcla(fill, bg)) < 4.5)) malo = true;

    var color = mejorTexto(bg);
    if (malo) pintar(el, color);

    // Elementos internos (texto en <span>, íconos, etc.)
    var hijos = el.querySelectorAll("*");
    for (var i = 0; i < hijos.length; i++) {
      var h = hijos[i];
      var hs = getComputedStyle(h);
      var hbg = parse(hs.backgroundColor);
      if (hbg && hbg.a >= 0.3) continue; // etiquetas con fondo propio (ej. contador)
      var hf = parse(hs.color);
      if (hf && ratio(bg, mezcla(hf, bg)) < 3) pintar(h, color);
    }
  }

  var pendiente = null;
  function revisar() {
    pendiente = null;
    var lista = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < lista.length; i++) {
      try { arreglar(lista[i]); } catch (e) {}
    }
  }
  function programar(ms) {
    clearTimeout(pendiente);
    pendiente = setTimeout(revisar, ms || 150);
  }

  // Cuándo volver a revisar
  document.addEventListener("DOMContentLoaded", function () { programar(100); programar(1200); });
  window.addEventListener("load", function () { programar(300); programar(1500); });
  window.addEventListener("hashchange", function () { programar(300); });
  ["mouseover", "mouseout", "focusin", "focusout", "click"].forEach(function (ev) {
    document.addEventListener(ev, function () { programar(300); }, true);
  });
  if (window.MutationObserver) {
    new MutationObserver(function () { programar(200); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState !== "loading") programar(100);
})();
