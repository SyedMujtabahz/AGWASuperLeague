import './style.css';
import { GOOGLE_FORM_URL, CONTACTS, WHATSAPP_MESSAGE } from './config.js';
import { initCricketScene } from './three/scene.js';

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* 1. Wire all "Register Now" CTAs to GOOGLE_FORM_URL */
const formReady =
  Boolean(GOOGLE_FORM_URL) &&
  GOOGLE_FORM_URL !== '#' &&
  GOOGLE_FORM_URL !== 'https://forms.gle/vPvbsigz9Z9Lcb4x8';

document.querySelectorAll('[data-register]').forEach((link) => {
  link.href = formReady ? GOOGLE_FORM_URL : '#';
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener noreferrer');

  if (!formReady) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Registration form opens soon — contact an organiser on WhatsApp below.');
    });
  }
});

/* 2. Populate WhatsApp Organiser Contact Cards */
const contactsEl = document.getElementById('contacts');
if (contactsEl) {
  const encodedMsg = encodeURIComponent(WHATSAPP_MESSAGE);
  contactsEl.innerHTML = CONTACTS.map(
    (c) => `
    <a
      class="person"
      href="https://wa.me/${c.wa}?text=${encodedMsg}"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ${c.name} on WhatsApp, ${c.display}"
    >
      <span class="role">${c.role}</span>
      <span class="name">${c.name}</span>
      <span class="num">${c.display}</span>
      <span class="chat">
        <svg aria-hidden="true"><use href="#wa-icon" /></svg>
        Chat on WhatsApp
      </span>
    </a>`
  ).join('');
}

/* 3. Mobile Nav Drawer & Scroll Spy */
const nav = document.getElementById('nav');
const toggle = document.getElementById('navToggle');
if (nav && toggle) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  document.querySelectorAll('#navLinks a').forEach((a) => {
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

const spyLinks = [...document.querySelectorAll('[data-spy]')];
const spyTargets = spyLinks.map((a) => document.querySelector(a.getAttribute('href')));

function updateSpy() {
  const y = window.scrollY + window.innerHeight * 0.35;
  let activeIdx = 0;
  spyTargets.forEach((sec, idx) => {
    if (sec && sec.offsetTop <= y) activeIdx = idx;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    activeIdx = spyTargets.length - 1;
  }
  spyLinks.forEach((a, idx) => a.classList.toggle('active', idx === activeIdx));
}
window.addEventListener('scroll', updateSpy, { passive: true });
updateSpy();

/* 4. Initialize Mobile-Optimized Three.js Scene */
const canvas = document.getElementById('bg-canvas');
const trophyZone = document.getElementById('trophy-touch-zone');
const equipmentZone = document.getElementById('equipment-stage');
const wicketsZone = document.getElementById('wickets-stage');
const fallbackImg = document.getElementById('trophy-fallback');

const sceneCtrl = initCricketScene({
  canvas,
  trophyZone,
  equipmentZone,
  wicketsZone,
  onFallback() {
    if (fallbackImg) fallbackImg.hidden = false;
  },
});

const rattleBtn = document.getElementById('rattle-btn');
if (rattleBtn && sceneCtrl) {
  rattleBtn.addEventListener('click', () => sceneCtrl.triggerWicketsPop());
}
if (wicketsZone && sceneCtrl) {
  wicketsZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sceneCtrl.triggerWicketsPop();
    }
  });
}
