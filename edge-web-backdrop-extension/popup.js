const buttons = document.querySelectorAll('.btn[data-mode]');
const animToggle = document.getElementById('animToggle');
const animStatus = document.getElementById('animStatus');
let animEnabled = true;

function updateActive(mode) {
  buttons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

function updateAnimUi(enabled) {
  animEnabled = enabled !== false;
  animToggle.classList.toggle('active', animEnabled);
  animStatus.textContent = animEnabled ? 'Ligado' : 'Estático';
  animStatus.style.color = animEnabled ? '#00e5ff' : '#888888';
}

chrome.storage.local.get({ mode: 'default', anim: true }, (res) => {
  updateActive(res.mode);
  updateAnimUi(res.anim);
});

buttons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    chrome.storage.local.set({ mode }, () => {
      updateActive(mode);
    });
  });
});

animToggle.addEventListener('click', () => {
  const next = !animEnabled;
  chrome.storage.local.set({ anim: next }, () => {
    updateAnimUi(next);
  });
});

// --- Per-site exclusion (disable the theme on the current site) ---
const siteToggle = document.getElementById('siteToggle');
const siteLabel = document.getElementById('siteLabel');
const siteStatus = document.getElementById('siteStatus');
let currentHost = null;
let excluded = [];

function updateSiteUi() {
  if (!currentHost) {
    siteToggle.disabled = true;
    siteToggle.style.opacity = '0.5';
    siteLabel.textContent = 'Site indisponível';
    siteStatus.textContent = '—';
    siteStatus.style.color = '#888888';
    return;
  }
  const off = excluded.indexOf(currentHost) !== -1;
  siteLabel.textContent = currentHost.length > 22 ? currentHost.slice(0, 21) + '…' : currentHost;
  siteStatus.textContent = off ? 'Desativado' : 'Ativo';
  siteStatus.style.color = off ? '#888888' : '#00e5ff';
}

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  try {
    const url = new URL(tabs && tabs[0] && tabs[0].url);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      currentHost = url.hostname.toLowerCase();
    }
  } catch (e) {}
  chrome.storage.local.get({ excluded: [] }, (res) => {
    excluded = res.excluded || [];
    updateSiteUi();
  });
});

siteToggle.addEventListener('click', () => {
  if (!currentHost) return;
  const i = excluded.indexOf(currentHost);
  const next = i === -1 ? excluded.concat(currentHost) : excluded.filter((h) => h !== currentHost);
  chrome.storage.local.set({ excluded: next }, () => {
    excluded = next;
    updateSiteUi();
  });
});
