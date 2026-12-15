(function () {
  'use strict';

  // ---- Configuração ----
  // ID do Google Analytics (ex.: 'G-XXXXXXXXXX'). Vazio = nada é carregado nem exibido.
  var GA_ID = 'G-9VFE70PWKH';
  var WHATSAPP = '5513996936298';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  // ---- Sol: raios desenhados conforme a rolagem ----
  function Sun(svg, getTarget, getRot) {
    this.getRot = getRot;
    this.rays = Array.prototype.slice.call(svg.querySelectorAll('.ray'));
    this.svg = svg;
    this.getTarget = getTarget;
    this.cur = 0;
    this.rays.forEach(function (r) { r.style.strokeDasharray = '1'; });
    this.render(0);
  }
  Sun.prototype.render = function (p) {
    var n = this.rays.length;
    for (var i = 0; i < n; i++) {
      var local = clamp(p * 1.7 - (i / n) * 0.7, 0, 1);
      this.rays[i].style.strokeDashoffset = String(1 - local);
    }
    var deg = this.getRot ? this.getRot(p) : p * 40;
    this.svg.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
  };

  var suns = [];
  var heroSvg = document.querySelector('.sun-hero');
  var footSvg = document.querySelector('.sun-foot');

  if (heroSvg) {
    var hero = document.getElementById('abertura');
    suns.push(new Sun(heroSvg,
      function () { return 1; },
      function () { return window.scrollY * 0.05; }));
  }
  if (footSvg) {
    suns.push(new Sun(footSvg, function () {
      var r = footSvg.getBoundingClientRect();
      return clamp((window.innerHeight - r.top) / (window.innerHeight * 0.4), 0, 1);
    }));
  }

  if (reduce) {
    suns.forEach(function (s) { s.rays.forEach(function (r) { r.style.strokeDashoffset = '0'; }); s.svg.style.transform = 'none'; });
  } else if (suns.length) {
    var running = false;
    var tick = function () {
      var moving = false;
      suns.forEach(function (s) {
        var t = s.getTarget();
        var d = t - s.cur;
        if (Math.abs(d) > 0.002) { s.cur += d * 0.08; moving = true; } else { s.cur = t; }
        s.render(s.cur);
      });
      if (moving) { requestAnimationFrame(tick); } else { running = false; }
    };
    var kick = function () { if (!running) { running = true; requestAnimationFrame(tick); } };
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    kick();
  }

  // ---- Entrada suave das seções ----
  var blocks = document.querySelectorAll('.bloco, .galeria .frame, .form, .aviso');
  blocks.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    blocks.forEach(function (el) { io.observe(el); });
  } else {
    blocks.forEach(function (el) { el.classList.add('in'); });
  }

  // ---- Botão flutuante: some enquanto o botão do Hero está na tela ----
  var fab = document.querySelector('.wpp-fab');
  var heroBtn = document.querySelector('.hero .actions');
  if (fab && heroBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      fab.classList.toggle('is-away', entries[0].isIntersecting);
    }, { threshold: 0.1 }).observe(heroBtn);
  }

  // ---- Formulário que abre no WhatsApp ----
  var form = document.getElementById('form-wpp');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nome = document.getElementById('f-nome').value.trim();
      var sel = document.getElementById('f-tiragem');
      var msg = document.getElementById('f-msg').value.trim();
      if (!nome || !sel.value) { form.reportValidity(); return; }
      var preco = sel.options[sel.selectedIndex].getAttribute('data-price');
      var txt = 'Olá, Maya! Meu nome é ' + nome + '. Quero a tiragem: ' + sel.value + ' (' + preco + ').';
      if (msg) { txt += ' ' + msg; }
      track('formulario_whatsapp', { tiragem: sel.value });
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    });
  }

  // ---- Google Analytics (somente com ID e após aceite) ----
  var consentKey = 'maya-cookies';
  var gaOn = false;

  function loadGA() {
    if (gaOn || !GA_ID) { return; }
    gaOn = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }
  function track(name, params) {
    if (gaOn && window.gtag) { window.gtag('event', name, params || {}); }
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-ga]');
    if (a) { track('clique_' + a.getAttribute('data-ga'), { link: a.getAttribute('href') || '' }); }
  });

  function readConsent() { try { return localStorage.getItem(consentKey); } catch (e) { return null; } }
  function saveConsent(v) { try { localStorage.setItem(consentKey, v); } catch (e) { /* sem armazenamento */ } }

  if (GA_ID) {
    var c = readConsent();
    if (c === 'sim') {
      loadGA();
    } else if (c !== 'nao') {
      var bar = document.createElement('div');
      bar.className = 'cookies';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Aviso de cookies');
      bar.innerHTML = '<p>Usamos cookies de estatísticas (Google Analytics) para entender como esta página é usada. Você aceita?</p>' +
        '<div><button type="button" class="btn btn-sm" data-c="sim">Aceitar</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-c="nao">Recusar</button></div>';
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-c]');
        if (!b) { return; }
        saveConsent(b.getAttribute('data-c'));
        if (b.getAttribute('data-c') === 'sim') { loadGA(); }
        bar.remove();
      });
      document.body.appendChild(bar);
    }
  }
})();
