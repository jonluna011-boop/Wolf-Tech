/* WOLF-TECH · Funciones del sitio */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* 1. Menú móvil */
  var boton = $(".hamburguesa"), menu = $(".menu");
  function cerrarMenu() {
    menu.classList.remove("abierto");
    boton.setAttribute("aria-expanded", "false");
  }
  boton.addEventListener("click", function () {
    var abierto = menu.classList.toggle("abierto");
    boton.setAttribute("aria-expanded", String(abierto));
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) cerrarMenu(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrarMenu(); boton.focus(); }
  });

  /* 2. Año actual en el pie */
  $$(".anio").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* 3. Aparición suave al desplazarse */
  var elementos = $$(".revelar");
  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    elementos.forEach(function (el) { obs.observe(el); });
  } else elementos.forEach(function (el) { el.classList.add("visible"); });

  /* 4. Buscador del blog (ignora acentos) */
  var buscar = $("#buscar");
  if (buscar) {
    var normal = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    buscar.addEventListener("input", function () {
      var q = normal(buscar.value.trim()), n = 0;
      $$(".articulo-card").forEach(function (c) {
        var ok = normal(c.textContent).indexOf(q) > -1;
        c.hidden = !ok;
        if (ok) { n++; c.classList.add("visible"); }
      });
      $("#sin-resultados").hidden = n > 0;
    });
  }

  /* 5. Validación de formularios */
  function mensaje(campo) {
    var v = campo.type === "checkbox" ? campo.checked : campo.value.trim();
    if (campo.required && !v) return campo.type === "checkbox" ? "Marca esta casilla para continuar." : "Completa este campo.";
    if (campo.type === "tel" && v) {
      var d = v.replace(/\D/g, "");
      if (!/^[\d\s()+-]+$/.test(v) || d.length < 10 || d.length > 13) return "Escribe un teléfono de 10 dígitos.";
    }
    if (campo.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Revisa tu correo electrónico.";
    if (campo.type === "file" && campo.files.length) {
      var f = campo.files[0];
      if (f.type.indexOf("image/") !== 0) return "El archivo debe ser una imagen.";
      if (f.size > 5 * 1024 * 1024) return "La imagen debe pesar menos de 5 MB.";
    }
    return "";
  }
  function validar(campos) {
    var primero = null;
    campos.forEach(function (c) {
      var m = mensaje(c), caja = document.getElementById(c.id + "-error");
      c.setAttribute("aria-invalid", m ? "true" : "false");
      if (caja) caja.textContent = m;
      if (m && !primero) primero = c;
    });
    if (primero) primero.focus();
    return !primero;
  }
  var visibles = "input:not([type=hidden]):not([name=_honey]),select,textarea";

  $$("form[data-validar]").forEach(function (form) {
    form.noValidate = true;
    var pasos = $$("fieldset[data-paso]", form), actual = 0;

    function mostrar(i, enfocar) {
      actual = i;
      pasos.forEach(function (p, n) { p.hidden = n !== i; });
      $$(".progreso li", form).forEach(function (li, n) {
        li.classList.toggle("activo", n <= i);
        if (n === i) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      if (enfocar) { var c = $(visibles, pasos[i]); if (c) c.focus(); }
    }
    if (pasos.length) {
      $$(".solo-js", form).forEach(function (el) { el.hidden = false; });
      mostrar(0);
      $$("[data-siguiente]", form).forEach(function (b) {
        b.addEventListener("click", function () { if (validar($$(visibles, pasos[actual]))) mostrar(actual + 1, true); });
      });
      $$("[data-atras]", form).forEach(function (b) {
        b.addEventListener("click", function () { mostrar(actual - 1, true); });
      });
      form.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && e.target.tagName === "INPUT" && actual < pasos.length - 1) {
          e.preventDefault(); $("[data-siguiente]", pasos[actual]).click();
        }
      });
    }

    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true") {
        var activo = document.activeElement; validar([e.target]); if (activo) activo.focus();
      }
    });

    form.addEventListener("submit", function (e) {
      if (!validar($$(visibles, form))) {
        e.preventDefault();
        var malo = $('[aria-invalid="true"]', form);
        if (pasos.length && malo) { mostrar(pasos.indexOf(malo.closest("fieldset"))); malo.focus(); }
        return;
      }
      /* Vista previa o archivo abierto en tu computadora: no se envía nada */
      if (window.VISTA_PREVIA || location.protocol === "file:") {
        e.preventDefault();
        var aviso = document.createElement("div");
        aviso.className = "confirmacion"; aviso.setAttribute("role", "status"); aviso.tabIndex = -1;
        aviso.innerHTML = "<h2>¡Datos completos!</h2><p>Esta es una prueba: <strong>no se envió ningún mensaje</strong>. Los envíos funcionan cuando el sitio está publicado en internet.</p>";
        form.replaceWith(aviso); aviso.focus();
        return;
      }
      /* Sitio publicado: FormSubmit regresa a gracias.html al terminar */
      $('[name="_next"]', form).value = new URL("gracias.html", location.href).href;
    });
  });

  /* 6. Preseleccionar el servicio: cotiza.html?falla=pantalla */
  window.preseleccionar = function (consulta) {
    var falla = new URLSearchParams(consulta).get("falla"), sel = $("#falla");
    if (falla && sel) $$("option", sel).forEach(function (o) { if (o.dataset.id === falla) sel.value = o.value; });
  };
  window.preseleccionar(location.search);
})();
