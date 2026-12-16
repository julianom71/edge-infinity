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
