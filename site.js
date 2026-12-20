const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const narrowScreen = window.matchMedia('(max-width: 640px)');

function closeMenu(returnFocus = false) {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.hidden = narrowScreen.matches;
  if (returnFocus) menuButton.focus();
}

if (menuButton && navigation) {
  menuButton.hidden = false;
  closeMenu();
  menuButton.addEventListener('click', () => {
    const expanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!expanded));
    navigation.hidden = expanded;
  });
  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });
  function closeOutsideMenu(event) {
    if (menuButton.getAttribute('aria-expanded') === 'true'
        && !menuButton.contains(event.target) && !navigation.contains(event.target)) {
      closeMenu();
    }
  }
  document.addEventListener('pointerdown', closeOutsideMenu);
  document.addEventListener('focusin', closeOutsideMenu);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });
  narrowScreen.addEventListener('change', () => closeMenu());
}


// Paint only the hovered button, at most once per frame.
(() => {
  const canLight = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  for (const button of document.querySelectorAll('.header-mail, .contact-route, .requisites-download')) {
    let frame = 0;
    let x, y;
    function paint() {
      frame = 0;
      const box = button.getBoundingClientRect();
      button.style.setProperty('--light-x', (x - box.left) + 'px');
      button.style.setProperty('--light-y', (y - box.top) + 'px');
      button.classList.add('is-lit');
    }
    function follow(event) {
      if (!canLight.matches || event.pointerType === 'touch') return;
      if (narrowScreen.matches && button.classList.contains('header-mail')) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function fade() {
      cancelAnimationFrame(frame);
      frame = 0;
      button.classList.remove('is-lit');
    }
    button.addEventListener('pointerenter', follow);
    button.addEventListener('pointermove', follow);
    button.addEventListener('pointerleave', fade);
    button.addEventListener('pointercancel', fade);
    window.addEventListener('blur', fade);
    canLight.addEventListener('change', fade);
    narrowScreen.addEventListener('change', fade);
  }
})();

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: .05 });
    document.querySelectorAll('.about-copy, .about-photo, .contact-card, .map-panel').forEach((element) => {
      element.classList.add('reveal-pending');
      observer.observe(element);
    });
    document.addEventListener('focusin', (event) => {
      const element = event.target.closest('.reveal-pending');
      if (element) { element.classList.add('reveal-visible'); observer.unobserve(element); }
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        observer.disconnect();
        document.querySelectorAll('.reveal-pending').forEach(e => e.classList.add('reveal-visible'));
      }
    });
  }
  const progress = document.querySelector('.reading-progress');
  const topButton = document.querySelector('.scroll-top');
  if (topButton) topButton.hidden = false;
  const sections = [...document.querySelectorAll('main > section')];
  // Only links within this page follow the scroll position.
  const navLinks = [...document.querySelectorAll('#navigation a[href^="#"]')];
  let pending = false;
  function update() {
    pending = false;
    const offset = window.scrollY;
    const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (progress) {
      progress.hidden = maximum === 0;
      progress.firstElementChild.style.transform = `scaleX(${maximum ? Math.min(1, offset / maximum) : 0})`;
    }
    const current = sections.filter(e => e.getBoundingClientRect().top <= window.innerHeight * .35).at(-1);
    let target = null;
    if (current?.id === 'sec-69fc') target = '#sec-69fc';
    else if (current?.id === 'sec-a2cb') target = '#sec-a2cb';
    else if (current && current.id !== 'sec-44bd') target = '#sec-6db2';
    navLinks.forEach(link => {
      if (link.getAttribute('href') === target) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('stak:analytics-consent', schedule);
  topButton?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });
  schedule();
})();

;(() => {
  function protectMap(container, map) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-activate';
    const hint = document.createElement('span');
    hint.textContent = 'Нажмите для управления картой';
    button.append(hint);
    button.setAttribute('aria-label', hint.textContent + ' — ' + (map.title || map.dataset.place));
    container.classList.add('map-gate');
    container.append(button);
    map.inert = true;
    button.addEventListener('click', () => {
      button.hidden = true;
      map.inert = false;
      map.focus({preventScroll: true});
    });
    function lockOutside(event) {
      if (button.hidden && !container.contains(event.target)) {
        map.inert = true;
        button.hidden = false;
      }
    }
    document.addEventListener('pointerdown', lockOutside);
    document.addEventListener('focusin', lockOutside);
  }

  const nearby = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      nearby.unobserve(target);
      target.src = target.dataset.mapSrc;
      protectMap(target.parentElement, target);
    }
  }, {rootMargin: '650px 0px'});
  document.querySelectorAll('iframe[data-map-src]').forEach(frame => nearby.observe(frame));
})();
