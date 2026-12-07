// Wójcik-Lis - propozycja przebudowy: nagłówek, szuflada, odsłanianie, zakładki, biogramy, formularz.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* intro hero */
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('is-ready')));

/* nagłówek po przewinięciu + pasek szybkiego kontaktu */
const hdr = $('#hdr');
const quick = $('.quick');
const hero = $('.hero');
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = scrollY;
  hdr.classList.toggle('is-scrolled', y > 24);
  quick?.classList.toggle('is-on', y > hero.offsetHeight * 0.6);
  if (!reduced && innerWidth > 960) {
    const img = $('.hero__media .arch img');
    if (img && y < hero.offsetHeight) img.style.setProperty('--py', `${y * 0.08}px`);
  }
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* szuflada */
const drawer = $('#drawer');
const burger = $('.burger');
let lastFocus = null;
const focusables = () => $$('a[href], button:not([disabled])', drawer);
const openDrawer = () => {
  lastFocus = document.activeElement;
  drawer.hidden = false;
  document.body.style.overflow = 'hidden';
  burger.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
  setTimeout(() => $('.drawer__close', drawer).focus(), 60);
};
const closeDrawer = (restore = true) => {
  drawer.classList.remove('is-open');
  burger.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  setTimeout(() => { drawer.hidden = true; }, reduced ? 0 : 450);
  if (restore) lastFocus?.focus();
};
burger.addEventListener('click', openDrawer);
drawer.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeDrawer();
  else if (e.target.closest('a')) closeDrawer(false);
});
drawer.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDrawer();
  if (e.key !== 'Tab') return;
  const f = focusables();
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
matchMedia('(min-width: 1181px)').addEventListener('change', (e) => { if (e.matches && !drawer.hidden) closeDrawer(false); });

/* odsłanianie przy przewijaniu */
const revealEls = $$('[data-reveal]');
if ('IntersectionObserver' in window && !reduced) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-in'));
}

/* aktywna sekcja w menu */
const navLinks = $$('.nav a[href^="#"]');
const spy = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });

/* zakładki oferty */
const tabs = $$('[role="tab"]');
const bar = $('.tabs__bar');
const moveBar = (tab) => {
  bar.style.setProperty('--x', `${tab.offsetLeft}px`);
  bar.style.setProperty('--w', `${tab.offsetWidth}px`);
};
const selectTab = (tab, focus = false) => {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls'));
    panel.hidden = !on;
    if (on) {
      $$('li', panel).forEach((li, i) => li.style.setProperty('--i', i));
      panel.classList.remove('is-anim');
      void panel.offsetWidth;
      panel.classList.add('is-anim');
    }
  });
  moveBar(tab);
  if (focus) tab.focus();
};
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (e) => {
    const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    selectTab(tabs[(map[e.key] + tabs.length) % tabs.length], true);
  });
});
document.fonts?.ready.then(() => moveBar($('[role="tab"][aria-selected="true"]')));
addEventListener('resize', () => moveBar($('[role="tab"][aria-selected="true"]')));
moveBar(tabs[0]);
$$('[data-tab]').forEach((a) => a.addEventListener('click', () => selectTab($(`#t-${a.dataset.tab}`))));

/* biogramy */
$$('.toggle').forEach((btn) => {
  const bio = document.getElementById(btn.getAttribute('aria-controls'));
  const label = $('span', btn);
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Zwiń biogram' : 'Pełny biogram';
    if (reduced) { bio.hidden = !open; return; }
    if (open) {
      bio.hidden = false;
      bio.animate([{ height: '0px', opacity: 0 }, { height: `${bio.scrollHeight}px`, opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' });
    } else {
      bio.animate([{ height: `${bio.scrollHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.22,1,.36,1)' })
        .finished.then(() => { bio.hidden = true; });
    }
  });
});

/* formularz (makieta: sprawdza pola, nic nie wysyła) */
const form = $('.form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const status = $('.form__status', form);
  let firstBad = null;
  $$('input, textarea', form).forEach((f) => {
    const bad = !f.checkValidity() || !f.value.trim();
    f.setAttribute('aria-invalid', String(bad));
    if (bad && !firstBad) firstBad = f;
  });
  if (firstBad) {
    status.textContent = 'Uzupełnij zaznaczone pola.';
    firstBad.focus();
    return;
  }
  status.textContent = 'Dziękujemy. To podgląd projektu, wiadomość nie została wysłana.';
  form.reset();
  $$('[aria-invalid]', form).forEach((f) => f.removeAttribute('aria-invalid'));
});
