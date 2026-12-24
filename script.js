'use strict';

function initTheme() {
  const key = 'rossin-theme';
  const toggles = document.querySelectorAll('.theme-toggle-btn');

  function applyTheme(dark) {
    document.body.classList.toggle('dark-theme', dark);
    toggles.forEach(button => button.setAttribute('aria-pressed', String(dark)));
  }

  try {
    applyTheme(localStorage.getItem(key) === 'dark');
  } catch {
    // When storage is blocked, the theme still works for this page.
    applyTheme(false);
  }

  let dark = document.body.classList.contains('dark-theme');
  const taps = [];
  function toggleTheme() {
    if (document.body.classList.contains('twilight')) {
      document.body.classList.remove('twilight');
      applyTheme(dark);
      return;
    }

    const now = performance.now();
    while (taps.length && now - taps[0] > 3000) taps.shift();
    taps.push(now);
    dark = !dark;
    applyTheme(dark);
    if (taps.length === 10) {
      taps.length = 0;
      document.body.classList.add('twilight');
      toggles.forEach(button => button.setAttribute('aria-pressed', 'mixed'));
    } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const wave = document.createElement('div');
      wave.className = dark ? 'theme-wave night' : 'theme-wave day';
      wave.setAttribute('aria-hidden', 'true');
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
      wave.addEventListener('animationcancel', () => wave.remove(), { once: true });
      document.body.append(wave);
    }
    try {
      localStorage.setItem(key, dark ? 'dark' : 'light');
    } catch {
      // Private browsing may prohibit writes.
    }
  }

  toggles.forEach(button => button.addEventListener('click', toggleTheme));
}

function initLanguage() {
  const button = document.getElementById('langBtn');
  const root = document.documentElement;
  const labels = document.querySelectorAll('[data-ru][data-en]');
  const fields = document.querySelectorAll('[data-ru-placeholder][data-en-placeholder]');
  const controls = [...document.querySelectorAll('#siteHeader .glass-btn')];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const transitions = new Map();

  button.addEventListener('click', () => {
    // Measure the current frame before interrupting a previous language change.
    const widths = controls.map(control => control.offsetWidth);
    transitions.forEach(animation => animation.cancel());
    transitions.clear();
    const language = root.lang === 'ru' ? 'en' : 'ru';
    root.lang = language;
    button.querySelector('.btn-text').textContent = language.toUpperCase();
    labels.forEach(label => {
      label.textContent = label.dataset[language];
    });
    fields.forEach(field => {
      field.placeholder = field.dataset[language + 'Placeholder'];
    });
    if (!motion.matches) return;
    const targets = controls.map(control => control.offsetWidth);
    controls.forEach((control, index) => {
      if (widths[index] === targets[index]) return;
      const animation = control.animate(
        [{ width: widths[index] + 'px' }, { width: targets[index] + 'px' }],
        { duration: 340, easing: 'cubic-bezier(.32, 0, .68, 1)' }
      );
      transitions.set(control, animation);
      animation.onfinish = () => {
        if (transitions.get(control) === animation) transitions.delete(control);
      };
    });
  });
}

function initSocialMenu() {
  const header = document.getElementById('headerStack');
  const trigger = document.getElementById('socialTrigger');
  const menu = document.getElementById('socialDropdown');

  function setOpen(open) {
    menu.classList.toggle('open', open);
    menu.inert = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }

  trigger.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setOpen(false);
      trigger.focus();
    }
  });
}

function initNavigation() {
  const buttons = document.querySelectorAll('[data-nav]');
  const pages = document.querySelectorAll('.tab-page');
  const dots = document.querySelector('.nav-dots');

  function showPage(name) {
    pages.forEach(page => page.classList.toggle('active', page.id === 'page-' + name));
    buttons.forEach(button => {
      const current = button.dataset.nav === name;
      button.classList.toggle('active', current);
      button.setAttribute('aria-pressed', String(current));
    });
    dots.classList.toggle('hidden', name !== 'main');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => showPage(button.dataset.nav));
  });
  const logo = document.getElementById('logoBtn');
  logo.addEventListener('click', () => showPage('main'));
}

function initSectionDots() {
  const header = document.getElementById('headerStack');
  const bar = document.querySelector('.nav-dots');
  const dots = [...bar.querySelectorAll('.nav-dot')];
  const sections = dots.map(dot => document.getElementById(dot.dataset.target));
  let pointerId = null;
  let activeIndex = -1;

  function markActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
      dot.setAttribute('aria-pressed', String(i === index));
    });
  }

  function scrollToSection(index, behavior = 'smooth') {
    markActive(index);
    const top = sections[index].getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top - header.offsetHeight - 12), behavior });
  }

  const hint = document.querySelector('.scroll-hint');
  hint.addEventListener('click', () => scrollToSection(1));

  function nearestDot(event) {
    const horizontal = getComputedStyle(bar).flexDirection === 'row';
    const distances = dots.map(dot => {
      const rect = dot.getBoundingClientRect();
      return horizontal
        ? Math.abs(event.clientX - rect.left - rect.width / 2)
        : Math.abs(event.clientY - rect.top - rect.height / 2);
    });
    return distances.indexOf(Math.min(...distances));
  }

  // Touch browsers can keep :hover after the finger is lifted.
  bar.addEventListener('pointerenter', event => {
    if (pointerId === null) bar.classList.toggle('mouse-hover', event.pointerType === 'mouse');
  });
  bar.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointerId !== null) return;
    pointerId = event.pointerId;
    bar.setPointerCapture(pointerId);
    bar.classList.toggle('holding', event.pointerType !== 'mouse');
    scrollToSection(nearestDot(event));
  });

  bar.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    const index = nearestDot(event);
    if (index !== activeIndex) scrollToSection(index, 'auto');
  });

  function endPress(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    bar.classList.remove('holding');
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    bar.addEventListener(type, endPress);
  }

  dots.forEach((dot, index) => {
    dot.addEventListener('click', event => {
      if (event.detail === 0) scrollToSection(index);
    });
  });

  function syncScroll() {
    hint.classList.toggle('scrolled', window.scrollY > 24);
    if (pointerId !== null || bar.classList.contains('hidden')) return;
    const threshold = Math.max(header.offsetHeight + 120, window.innerHeight * .45);
    const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);
    markActive(Math.max(index, 0));
  }

  window.addEventListener('scroll', syncScroll, { passive: true });
  window.addEventListener('resize', syncScroll);
  syncScroll();
}

function initLogoScroll() {
  const logo = document.getElementById('logoBtn');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastY = window.scrollY;
  let reset;
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - lastY;
    lastY = window.scrollY;
    if (!delta || reduced.matches) return;
    const shift = Math.sign(delta) * Math.min(7, 2 + Math.abs(delta) / 6);
    logo.style.setProperty('--logo-shift', shift + 'px');
    clearTimeout(reset);
    reset = setTimeout(() => logo.style.removeProperty('--logo-shift'), 140);
  }, { passive: true });
}

function initGlassPress() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function flash(event) {
    if (reduced.matches) return;
    const keyboard = event.type === 'click';
    if (keyboard ? event.detail !== 0 : event.button !== 0 || !event.isPrimary) return;
    const button = event.target.closest('.glass-btn, .theme-toggle-btn, #menuToggle, .modal-close, .drawer-close, .btn-accent, .nav-dot');
    if (!button || button.matches(':disabled')) return;
    const rect = button.getBoundingClientRect();
    const percent = value => Math.max(0, Math.min(100, 100 * value)) + '%';
    const x = keyboard ? '50%' : percent((event.clientX - rect.left) / rect.width);
    const y = keyboard ? '50%' : percent((event.clientY - rect.top) / rect.height);
    button.querySelector('.press-glint')?.remove();
    const glint = document.createElement('i');
    glint.className = 'press-glint';
    glint.setAttribute('aria-hidden', 'true');
    glint.style.setProperty('--origin', x + ' ' + y);
    button.append(glint);
    const effect = glint.animate([
      { clipPath: 'circle(0% at ' + x + ' ' + y + ')', opacity: .95 },
      { clipPath: 'circle(145% at ' + x + ' ' + y + ')', opacity: 0 }
    ], { duration: 480, easing: 'cubic-bezier(.15,.65,.3,1)' });
    effect.onfinish = effect.oncancel = () => glint.remove();
  }
  document.addEventListener('pointerdown', flash, true);
  document.addEventListener('click', flash, true);
}

function initGlassNavigation() {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  document.querySelectorAll('#headerStack .glass-container').forEach(group => {
    function illuminate(event) {
      if (!motion.matches || event.pointerType === 'touch') return;
      const x = event.clientX - group.getBoundingClientRect().left;
      group.style.setProperty('--light-x', x + 'px');
    }
    group.addEventListener('pointerenter', illuminate);
    group.addEventListener('pointermove', illuminate);
    initSlidingPill(group);
  });
}

function initSlidingPill(nav) {
  let hovered;
  let previous;
  let lastX;
  let lastWidth;
  function update() {
    const target = hovered || nav.querySelector(':focus-visible');
    if (target !== previous) {
      nav.classList.toggle('sliding', Boolean(previous && target));
      nav.classList.toggle('toward-end', Boolean(previous && target && target.offsetLeft > previous.offsetLeft));
      previous = target;
    }
    nav.classList.toggle('highlighted', Boolean(target));
    if (!target) return;
    lastX = target.offsetLeft;
    lastWidth = target.offsetWidth;
    nav.style.setProperty('--pill-x', lastX + 'px');
    nav.style.setProperty('--pill-width', lastWidth + 'px');
  }
  // Width animations already supply an interpolated position on every frame.
  // Only animate the pill separately when moving between buttons.
  const resize = new ResizeObserver(() => {
    if (!previous || (previous.offsetLeft === lastX && previous.offsetWidth === lastWidth)) return;
    nav.classList.remove('sliding', 'toward-end');
    update();
  });
  nav.querySelectorAll('.glass-btn').forEach(button => {
    resize.observe(button);
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = button;
      update();
    });
  });
  nav.addEventListener('pointerleave', () => {
    hovered = null;
    update();
  });
  nav.addEventListener('focusin', update);
  nav.addEventListener('focusout', () => requestAnimationFrame(update));
}

function initPhoneMenu() {
  const narrow = matchMedia('(max-width: 850px)');
  const menu = document.getElementById('phoneMenu');
  const trigger = document.getElementById('menuToggle');
  const logo = document.getElementById('logoBtn');
  const actions = document.querySelector('.header-actions');
  const left = logo.parentElement;
  const right = actions.parentElement;
  const panel = menu.querySelector('.drawer-panel');
  let exit;
  function close(immediate = false) {
    exit?.cancel();
    if (!menu.open) return;
    if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      menu.close();
      return;
    }
    exit = panel.animate([{ transform: 'translateX(-100%)' }],
      { duration: 210, easing: 'ease-in', fill: 'forwards' });
    exit.onfinish = () => { menu.close(); exit.cancel(); };
  }
  function layout() {
    close(true);
    actions.classList.toggle('glass-container', !narrow.matches);
    (narrow.matches ? panel.querySelector('.drawer-brand') : left).prepend(logo);
    (narrow.matches ? panel.querySelector('.drawer-links') : right).prepend(actions);
  }
  trigger.addEventListener('click', () => {
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
  menu.addEventListener('cancel', event => { event.preventDefault(); close(); });
  menu.addEventListener('click', event => {
    if (event.target === menu || event.target.closest('.drawer-close')) close();
    if (event.target.closest('#logoBtn, #userMenuBtn')) close(true);
  }, true);
  narrow.addEventListener('change', layout);
  layout();
}

function initAccountDialogs() {
  const profile = document.getElementById('userMenuBtn');
  const login = document.getElementById('loginModal');
  const register = document.getElementById('registerModal');

  function showDialog(dialog) {
    for (const panel of [login, register]) {
      panel.querySelector('.reveal-password').setAttribute('aria-pressed', 'false');
      panel.querySelector('input[autocomplete$="-password"]').type = 'password';
    }
    for (const element of document.body.children) {
      if (!element.matches('.modal, script')) element.inert = Boolean(dialog);
    }
    login.classList.toggle('active', dialog === login);
    register.classList.toggle('active', dialog === register);
    if (dialog) dialog.querySelector('input').focus();
    else (profile.offsetWidth ? profile : document.getElementById('menuToggle')).focus();
  }

  profile.addEventListener('click', () => showDialog(login));
  for (const dialog of [login, register]) {
    const password = dialog.querySelector('input[autocomplete$="-password"]');
    const reveal = dialog.querySelector('.reveal-password');
    reveal.addEventListener('click', () => {
      const visible = password.type === 'password';
      password.type = visible ? 'text' : 'password';
      reveal.setAttribute('aria-pressed', String(visible));
    });
    dialog.querySelector('.modal-close').removeAttribute('title');
    dialog.addEventListener('click', event => {
      if (event.target === dialog) showDialog(null);
    });
  }
  document.getElementById('switchToLogin').addEventListener('click', () => showDialog(login));
  document.getElementById('switchToRegister').addEventListener('click', () => showDialog(register));
  document.querySelectorAll('.modal-close').forEach(button => {
    button.addEventListener('click', () => showDialog(null));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.querySelector('.modal.active')) showDialog(null);
  });
}

function initFirebase() {
  if (!window.firebase) return;

  const firebaseConfig = {
    apiKey: "AIzaSyDAdQPolnxXqtzQc8k5PjelGNYcdmV7ah8",
    authDomain: "rossin-3db50.firebaseapp.com",
    projectId: "rossin-3db50",
    storageBucket: "rossin-3db50.firebasestorage.app",
    messagingSenderId: "228441816584",
    appId: "1:228441816584:web:faa5e64ed48dc1a5f2dbbd",
    measurementId: "G-N6W4JD0G3Y"
  };
  firebase.initializeApp(firebaseConfig);
  window.firebaseAuth = firebase.auth();
}

async function ensureWordmark() {
  try {
    const faces = await document.fonts.load('400 64px "Fortnite Battlefest"', 'ROSSIN');
    const wordmark = document.querySelector('#hero .text-gradient');
    const family = getComputedStyle(wordmark).fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (faces.length && family.toLowerCase() === 'fortnite battlefest') return;
  } catch {
    // Some browsers block downloadable fonts.
  }
  if (location.protocol === 'file:' || !CSS.supports('mask-image', 'url("x")')) return;
  const outline = new Image();
  outline.onload = () => document.documentElement.classList.add('wordmark-outline');
  outline.src = 'img/rossin-wordmark.svg';
}

ensureWordmark();
initTheme();
initLanguage();
initSocialMenu();
initNavigation();
initGlassNavigation();
initGlassPress();
initLogoScroll();
initSectionDots();
initAccountDialogs();
initPhoneMenu();
document.addEventListener('DOMContentLoaded', initFirebase);
