const nav = document.querySelector('#navigation');
const menu = document.querySelector('.menu-toggle');

if (nav && menu) {
  const mobile = window.matchMedia('(max-width: 960px)');

  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
  }

  function updateMenu() {
    menu.hidden = !mobile.matches;
    closeMenu();
  }

  updateMenu();
  mobile.addEventListener('change', updateMenu);
  menu.addEventListener('click', () => {
    const expanded = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!expanded));
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
}

const filters = document.querySelector('.filters');
if (filters) {
  const buttons = Array.from(filters.querySelectorAll('button'));
  const reviews = Array.from(document.querySelectorAll('[data-review]'));

  function selectReviews(filter) {
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button === filter)));
    reviews.forEach((review) => {
      review.hidden = filter.dataset.filter !== 'all' && review.dataset.review !== filter.dataset.filter;
    });
  }

  const branch = new URLSearchParams(location.search).get('branch');
  const initialFilter = buttons.find((button) => button.dataset.filter === branch);
  if (initialFilter) selectReviews(initialFilter);

  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-filter]');
    if (filter) selectReviews(filter);
  });
}

function connectDialog(dialog, triggers, prepare) {
  if (typeof dialog?.showModal !== 'function') return;

  document.querySelectorAll(triggers).forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      prepare(link);
      dialog.showModal();
    });
  });
}

const visitDialog = document.querySelector('#visit-dialog');
if (visitDialog) {
  const options = Array.from(visitDialog.querySelectorAll('input[name="branch"]'));
  const contacts = Array.from(visitDialog.querySelectorAll('[data-branch]'));

  function selectBranch(branch) {
    options.forEach((option) => { option.checked = option.value === branch; });
    contacts.forEach((contact) => { contact.hidden = contact.dataset.branch !== branch; });
  }

  visitDialog.addEventListener('change', (event) => {
    if (event.target.name === 'branch') selectBranch(event.target.value);
  });
  connectDialog(visitDialog, '[data-visit]', (link) => {
    if (link.dataset.visit) selectBranch(link.dataset.visit);
  });
}

const awardDialog = document.querySelector('#award-dialog');
connectDialog(awardDialog, '[data-award]', (link) => {
  const title = link.dataset.award || link.querySelector('strong').textContent;
  const image = awardDialog.querySelector('img');
  awardDialog.classList.toggle('dialog-wide', link.hasAttribute('data-wide'));
  awardDialog.classList.toggle('dialog-portrait', link.dataset.wide === 'portrait');
  awardDialog.querySelector('h2').textContent = title;
  image.alt = title;
  image.src = link.href;
});

const videoDialog = document.querySelector('#video-dialog');
if (videoDialog) {
  const video = videoDialog.querySelector('video');
  const error = videoDialog.querySelector('.video-error');
  connectDialog(videoDialog, '[data-video]', (link) => {
    videoDialog.querySelector('h2').textContent = link.dataset.video;
    error.hidden = true;
    error.querySelector('a').href = link.href;
    video.poster = link.querySelector('img').src;
    video.src = link.href;
    video.play().catch(() => {});
  });
  video.addEventListener('error', () => { error.hidden = false; });
  videoDialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  });
}

function showAnchor(hash) {
  if (!hash) return;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  if (!target) return;
  let disclosure = target.closest('details');
  if (!disclosure) return;
  while (disclosure) {
    disclosure.open = true;
    disclosure = disclosure.parentElement.closest('details');
  }
  requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
}

if (document.querySelector('.disclosures')) {
  showAnchor(location.hash);
  window.addEventListener('hashchange', () => showAnchor(location.hash));
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash === location.hash) showAnchor(link.hash);
  });
}

const documentSearch = document.querySelector('[data-doc-search]');
if (documentSearch) {
  const input = documentSearch.querySelector('input');
  const count = documentSearch.querySelector('.search-count');
  const results = documentSearch.querySelector('ul');
  const normalize = (value) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const documents = new Map();

  document.querySelectorAll('.disclosures a[data-document]').forEach((link) => {
    if (!documents.has(link.href) && link.textContent.trim()) {
      documents.set(link.href, link.textContent.trim());
    }
  });

  documentSearch.hidden = false;
  input.addEventListener('input', () => {
    const query = normalize(input.value);
    results.replaceChildren();
    count.textContent = '';
    if (query.length < 2) return;

    const words = query.split(/\s+/);
    const matches = [...documents].filter(([, name]) => words.every((word) => normalize(name).includes(word)));
    count.textContent = matches.length ? `Найдено документов — ${matches.length}` : 'Документы с таким названием не найдены.';

    matches.forEach(([href, name]) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.dataset.document = '';
      link.textContent = name;
      item.append(link);
      results.append(item);
    });
  });
}

function setupCookiePreferences() {
  const key = 'mal-da-velik:embeds:v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const actions = `
    <div class="cookie-actions">
      <button type="button" class="button button-outline" data-choice="deny">Отклонить</button>
      <button type="button" class="button button-primary" data-choice="allow">Принять</button>
    </div>`;

  const banner = document.createElement('aside');
  banner.className = 'cookie-bar';
  banner.setAttribute('data-nosnippet', '');
  banner.setAttribute('aria-label', 'Файлы cookie');
  banner.innerHTML = `
    <svg class="cookie-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#f1bb79" d="M27 4A20.5 20.5 0 1 0 44 22C38 24 33 20 34 15C29 16 24 11 27 4Z"/>
      <path fill="#d98e56" d="M5 15A20.5 20.5 0 1 0 44 22C40 41 6 43 5 15Z"/>
      <g fill="#70394b"><circle cx="16" cy="14" r="2.9"/><circle cx="12" cy="26" r="2.3"/>
        <circle cx="25" cy="23" r="3.3"/><circle cx="21" cy="34" r="2.4"/><circle cx="34" cy="30" r="2.7"/></g>
      <circle cx="35" cy="6" r="3" fill="var(--coral)"/><circle cx="43" cy="13" r="2.3" fill="var(--peach)"/>
    </svg>
    <p>Мы можем использовать файлы cookie. <button type="button" class="cookie-link" aria-haspopup="dialog">Подробнее</button></p>
    ${actions}`;
  const hero = document.querySelector('.home .hero-copy');
  (hero || document.querySelector('.header')).after(banner);

  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'cookie-link';
  settings.textContent = 'Настройки cookies';
  settings.setAttribute('aria-haspopup', 'dialog');
  document.querySelector('.footer-nav').append(settings);

  const dialog = document.createElement('dialog');
  dialog.className = 'dialog cookie-dialog';
  dialog.setAttribute('aria-labelledby', 'cookie-title');
  dialog.innerHTML = `
    <div class="dialog-inner">
      <form method="dialog"><button class="close-button" aria-label="Закрыть" autofocus>×</button></form>
      <h2 id="cookie-title">Настройки cookies</h2>
      <p>С вашего согласия мы загрузим карты 2ГИС и видео YouTube. Эти сервисы получат ваш IP-адрес и данные браузера и смогут сохранить файлы cookie.</p>
      <p>При отказе можно разово открыть карту или видео. Контакты, запись и маршруты доступны всегда.</p>
      <p>Запомним ваш выбор в браузере на 180 дней. Изменить его можно внизу любой страницы. Удалить файлы cookie можно в настройках браузера.</p>
      <p>Как используют cookie <a href="https://law.2gis.ru/privacy/cookie/" target="_blank" rel="noopener noreferrer">2ГИС</a> и <a href="https://policies.google.com/technologies/cookies?hl=ru" target="_blank" rel="noopener noreferrer">Google</a></p>
      <p class="cookie-status"></p>
      ${actions}
    </div>`;
  document.body.append(dialog);

  // The parser cannot load the frames in <template>, even when scripting is disabled.
  const embeds = Array.from(document.querySelectorAll('template[data-embed]'), template => {
    const map = template.dataset.embed === 'map';
    const frame = template.content.querySelector('iframe').cloneNode(true);
    const prompt = document.createElement('div');
    prompt.className = frame.className + ' embed-prompt';
    prompt.innerHTML = `
      <p>${map ? 'При загрузке карты 2ГИС' : 'При загрузке видео YouTube'} получит ваш IP-адрес и сможет использовать cookies.</p>
      <button type="button" class="button button-outline">${map ? 'Показать карту' : 'Загрузить видео'} один раз</button>`;
    template.after(prompt);
    function setEnabled(enabled) {
      if (enabled) prompt.replaceWith(frame);
      else frame.replaceWith(prompt);
    }
    prompt.querySelector('button').addEventListener('click', () => {
      setEnabled(true);
      frame.focus({ preventScroll: true });
    });
    return setEnabled;
  });

  function readChoice() {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (stored?.expires > Date.now() && ['allow', 'deny'].includes(stored.choice)) return stored.choice;
      if (stored) localStorage.removeItem(key);
    } catch { /* Storage may be unavailable in a private browser. */ }
    return null;
  }

  function applyChoice(choice) {
    banner.hidden = choice !== null;
    dialog.querySelector('.cookie-status').textContent = {
      allow: 'Сейчас карты и видео разрешены.',
      deny: 'Сейчас карты и видео загружаются только по запросу.',
    }[choice] || '';
    embeds.forEach(setEnabled => setEnabled(choice === 'allow'));
  }

  function saveChoice(event) {
    const choice = event.target.closest('[data-choice]')?.dataset.choice;
    if (!choice) return;
    try {
      localStorage.setItem(key, JSON.stringify({ choice, expires: Date.now() + lifetime }));
    } catch { /* Apply only to the current page when storage is blocked. */ }
    if (dialog.open) dialog.close();
    applyChoice(choice);
  }

  settings.addEventListener('click', () => dialog.showModal());
  banner.querySelector('.cookie-link').addEventListener('click', () => dialog.showModal());
  banner.addEventListener('click', saveChoice);
  dialog.addEventListener('click', saveChoice);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) applyChoice(readChoice());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) applyChoice(readChoice());
  });
  applyChoice(readChoice());
}

setupCookiePreferences();
