const find = (selector, root = document) => root.querySelector(selector);
const fontButton = find('#enlarge');

function setFont(large) {
  document.documentElement.classList.toggle('large', large);
  fontButton.setAttribute('aria-pressed', large);
  fontButton.title = large ? 'Обычный шрифт' : 'Крупный шрифт';
  fontButton.setAttribute('aria-label', fontButton.title);
  find('.type-label',fontButton).textContent = fontButton.title;
  try { localStorage.setItem('large', large ? '1' : '0'); } catch {}
}
try { setFont(localStorage.getItem('large') === '1'); } catch {}
fontButton.onclick = () => setFont(!document.documentElement.classList.contains('large'));

const header = find('.site-header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Длинные переходы показывают только последний экран пути.
let scrollFrame;
function scrollToSection(section) {
  const max = document.documentElement.scrollHeight - innerHeight;
  const end = Math.max(0, Math.min(max, scrollY + section.getBoundingClientRect().top - header.offsetHeight));
  const distance = Math.max(-innerHeight, Math.min(innerHeight, end - scrollY));
  const start = performance.now();
  function move(now) {
    const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, now - start) / 220);
    window.scrollTo(0, end - distance * (1 - progress) ** 3);
    if (progress < 1) scrollFrame = requestAnimationFrame(move);
  }
  cancelAnimationFrame(scrollFrame);
  move(start);
}

if (!document.body.classList.contains('gallery')) {
  const sizeHeader = () => {
    document.documentElement.style.scrollPaddingTop = header.offsetHeight + 'px';
  };
  sizeHeader();
  new ResizeObserver(sizeHeader).observe(header);
  for (const type of ['wheel', 'touchstart', 'keydown', 'popstate']) {
    window.addEventListener(type, () => cancelAnimationFrame(scrollFrame), {passive:true});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]:not(.skip)');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section || reducedMotion.matches) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    section.tabIndex = -1;
    section.focus({preventScroll:true});
    scrollToSection(section);
  });
}

const moreWorks = find('.work-more');
moreWorks?.addEventListener('toggle', () => {
  if (moreWorks.open && matchMedia('(max-width: 760px)').matches &&
      moreWorks.getBoundingClientRect().bottom > innerHeight) {
    scrollToSection(moreWorks);
  }
});

const consult = find('#consult');
const copyPhone = find('#copy-phone');
const copyLabel = find('span', copyPhone);
const telephone = find('a[href^="tel:"]', consult);
copyPhone.onclick = async () => {
  try {
    await navigator.clipboard.writeText(telephone.getAttribute('href').slice(4));
    copyLabel.textContent = 'Номер скопирован';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(telephone);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copyLabel.textContent = 'Номер выделен. Нажмите Ctrl+C';
  }
};
document.addEventListener('click', event => {
  const button = event.target.closest('[data-contact]');
  if (!button) return;
  const code = button.dataset.contact;
  const model = code ? 'модель ПВ-' + code + ' «' + button.dataset.name + '»' : '';
  const message = model
    ? 'Здравствуйте! Меня интересует ' + model + '. Подскажите, пожалуйста, стоимость и срок изготовления.'
    : 'Здравствуйте! Хочу обсудить заказ памятника. Перезвоните мне, пожалуйста.';
  const preview = find('.quote-model');
  preview.hidden = !code;
  if (code) {
    const source = button.closest('#details') || find('#pv-' + code);
    find('.photo', preview).replaceWith(find('.photo', source).cloneNode(true));
    find('strong',preview).textContent = button.dataset.name;
    find('.code',preview).textContent = 'Модель ПВ-' + code;
  }
  copyLabel.textContent = 'Скопировать номер';
  find('#consult-title').textContent = code ? 'Узнать цену' : 'Консультация';
  find('#advice').textContent = model
    ? 'Назовите мастеру номер ПВ-' + code + ' и скажите, нужны ли портрет, доставка и установка.'
    : 'Позвоните нам, и мы поможем выбрать памятник, обсудим установку и ответим на вопросы.';
  const separator = /iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?';
  find('#sms').href = telephone.getAttribute('href').replace('tel:', 'sms:') + separator + 'body=' + encodeURIComponent(message);
  showDialog(consult, event);
});

function showDialog(dialog, event) {
  dialog.style.transformOrigin = event?.detail
    ? (event.clientX / innerWidth * 100) + '% ' + (event.clientY / innerHeight * 100) + '%'
    : 'center';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

document.querySelectorAll('dialog').forEach(dialog => {
  find('.close', dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});

const zoom = find('#zoom');
const zoomView = find('.zoom-view', zoom);
const scale = document.createElement('button');
scale.className = 'scale';
scale.type = 'button';
find('.close', zoom).before(scale);

function setZoom(large) {
  zoomView.classList.toggle('magnified', large);
  scale.textContent = large ? 'Целиком' : 'Увеличить';
  find('.zoom-tip', zoom).hidden = !large;
  zoomView.scrollTop = large ? (zoomView.scrollHeight - zoomView.clientHeight) / 2 : 0;
  zoomView.scrollLeft = (zoomView.scrollWidth - zoomView.clientWidth) / 2;
}
scale.onclick = () => {
  const large = !zoomView.classList.contains('magnified');
  setZoom(large);
  if (!reducedMotion.matches) {
    find('.photo', zoomView).animate([{scale:large ? .9 : 1.1}, {scale:1}], {duration:160, easing:'ease-out'});
  }
};

function openZoom(title, photo, event) {
  find('strong', zoom).textContent = title;
  zoomView.replaceChildren(photo);
  showDialog(zoom, event);
  setZoom(false);
}

// Один палец листает ракурсы, два временно увеличивают область между ними.
function photoGestures(viewport, step) {
  let start, pinch;
  function measure([a, b]) {
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    };
  }
  function reset() {
    start = null;
    if (!pinch) return;
    viewport.classList.remove('pinching');
    pinch.photo.style.transform = '';
    pinch = null;
  }
  viewport.addEventListener('touchstart', event => {
    const touches = event.touches;
    start = touches.length === 1 && !viewport.classList.contains('magnified') ? touches[0] : null;
    if (touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const photo = find('.photo', viewport);
    viewport.classList.add('pinching');
    const rect = photo.getBoundingClientRect();
    pinch = {photo, rect, origin:measure(touches)};
  }, {passive:false});
  viewport.addEventListener('touchmove', event => {
    if (step && start && event.touches.length === 1 && event.cancelable) {
      // Не даём инерции горизонтального свайпа поглотить следующее нажатие.
      const finger = event.touches[0];
      const dx = Math.abs(finger.clientX - start.clientX);
      if (dx > Math.max(6, Math.abs(finger.clientY - start.clientY) * 1.5)) event.preventDefault();
    }
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const {photo, rect, origin} = pinch;
    const point = measure(event.touches);
    const factor = Math.min(4, Math.max(1, point.distance / Math.max(1, origin.distance)));
    function offset(current, initial, center, size) {
      const limit = size * (factor - 1) / 2;
      const delta = current - initial + (center - initial) * (factor - 1);
      return Math.max(-limit, Math.min(limit, delta));
    }
    const x = offset(point.x, origin.x, rect.left + rect.width / 2, rect.width);
    const y = offset(point.y, origin.y, rect.top + rect.height / 2, rect.height);
    photo.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + factor + ')';
  }, {passive:false});
  viewport.addEventListener('touchend', event => {
    if (pinch && event.cancelable) event.preventDefault();
    if (start && step && !event.touches.length) {
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.clientY) * 1.5)) {
        if (event.cancelable) event.preventDefault();
        step(dx > 0 ? -1 : 1);
      }
    }
    reset();
  });
  viewport.addEventListener('touchcancel', reset);
  viewport.closest('dialog').addEventListener('close', reset);
}

function workPhoto(file, caption, small = false) {
  const img = document.createElement('img');
  img.alt = caption;
  if (small) img.loading = 'lazy';
  img.src = 'assets/works/' + file + (small ? '-s' : '') + '.webp';
  return img;
}

for (const button of document.querySelectorAll('[data-work]')) {
  button.onclick = event => {
    const photo = document.createElement('div');
    photo.className = 'photo own-photo';
    photo.append(workPhoto(button.dataset.work, button.textContent.trim()));
    openZoom(button.textContent.trim(), photo, event);
  };
}

const kitSizes = {
  compact: [['60 × 40', '40 × 20 × 15', '100 × 40']],
  single: [
    ['80 × 40', '40 × 20 × 15', '100 × 40'],
    ['90 × 45', '45 × 20 × 15', '100 × 45'],
    ['100 × 50', '50 × 20 × 15', '100 × 50']
  ],
  double: [
    ['100 × 50', '50 × 20 × 15', '100 × 100'],
    ['100 × 60', '50 × 20 × 15', '100 × 100']
  ]
};

function showDimensions(root, model, category) {
  const section = find('.dimensions', root);
  const table = find('table', section);
  const body = table.tBodies[0];
  const sizes = kitSizes[category];
  table.hidden = !sizes;
  body.replaceChildren();
  const measure = find('.measure', section);
  const kit = find('.kit', section);
  if (!sizes) {
    kit.textContent = model.kit;
    measure.textContent = category === 'angels'
      ? 'Высоту и толщину стелы подбираем под размер портрета и способ исполнения фигуры ангела.'
      : 'Размеры подбираем по участку. Для расчёта сообщите его длину и ширину.';
    return;
  }
  const standard = category === 'double' ? '100 × 60 × 5 см' : '100 × 50 × 5 см';
  kit.textContent = model.kit || 'Стела ' + standard + ' с художественным оформлением, подставка и цветник.';
  const rows = [...sizes].reverse();
  if (model.id === '02') rows.push(...kitSizes.compact);
  table.caption.textContent = model.custom ? 'Пример с одной стелой, см' : 'Варианты размеров, см';
  for (const dimensions of rows) {
    const row = body.insertRow();
    for (const value of dimensions) row.insertCell().textContent = value.replaceAll(' × ', ' × ');
  }
  measure.textContent = (category === 'double'
    ? 'Указаны ширина и высота стелы.'
    : 'Указаны высота и ширина стелы.') +
    ' Толщина — 5 или 6 см. Сечение стенок цветника — 5 × 8 см.';
}

function seriesViews({series, frame}) {
  const shot = (suffix, label) => ({
    style: 'studio series-' + series + suffix + ' pos-' + frame,
    label: 'Визуализация · ' + label
  });
  if (series === 'o') return [shot('', 'Спереди')];
  const front = shot('2', series === 'm' ? 'Вариант с плитой' : 'Спереди');
  const angle = shot('', 'Под углом');
  return ['l', 'm', 'n'].includes(series) ? [angle, front] : [front, angle];
}

function modelViews(model) {
  if (model.render) {
    return [['', 'Общий вид'], ['-front', 'Спереди'], ['-stele', 'Стела крупно']]
      .map(([suffix, label]) => ({
        style: 'studio render',
        src: model.render + suffix + '.webp',
        preview: suffix ? null : model.render + '-s.webp',
        label: 'Визуализация · ' + label
      }));
  }
  const {studio, frame, sheet, photos} = model;
  const drawings = model.series ? seriesViews(model) : studio ? [
    {style: 'studio studio-' + studio + ' pos-' + frame, label: 'Визуализация · Под углом'},
    {style: 'studio studio-' + studio + ' pos-' + (frame + 1), label: 'Визуализация · Спереди'}
  ] : [
    {style: 'sheet-' + sheet + ' pos-' + frame, label: 'Эскиз · Основной вид'},
    {style: 'alt-' + sheet + ' pos-' + frame, label: 'Эскиз · Другой ракурс'}
  ];
  return [
    ...drawings,
    ...(model.extra ? seriesViews(model.extra) : []),
    ...(photos || []).map(([file, label]) => {
      if (file.startsWith('dec-')) {
        return {file, label: /макет|эскиз/i.test(label) ? label : 'Фото · ' + label};
      }
      const actual = !/макет/i.test(label);
      return {file, label: actual ? 'Фото · ' + label : label + ' мастерской'};
    })
  ];
}

function renderView(photo, view, small = false) {
  photo.className = 'photo ' + (view.style || 'own-photo');
  photo.replaceChildren();
  if (view.src) {
    const img = document.createElement('img');
    img.alt = small ? '' : view.label;
    if (small) img.loading = 'lazy';
    img.src = small && view.preview ? view.preview : view.src;
    photo.append(img);
  }
  if (view.file) photo.append(workPhoto(view.file, small ? '' : view.label, small));
}

function mountCatalog() {
  const picker = find('.picker');
  const requested = new URLSearchParams(location.search).get('type');
  const link = [...picker.querySelectorAll('a')].find(a => a.dataset.type === requested) || find('a', picker);
  const items = models[link.dataset.type];
  const title = link.textContent;
  document.title = title + ' — Памятники Витебск';
  find('#current').textContent = title;
  find('summary', picker).setAttribute('aria-label', title + '. Сменить категорию');
  link.setAttribute('aria-current','page');
  document.addEventListener('click', e => {
    if (!picker.contains(e.target)) picker.open = false;
  });
  document.addEventListener('keydown', e => {
    if (picker.open && e.key === 'Escape') {
      picker.open = false;
      find('summary', picker).focus();
    }
  });
  picker.addEventListener('focusout', e => {
    if (e.relatedTarget && !picker.contains(e.relatedTarget)) picker.open = false;
  });

  const feed = find('#feed');
  feed.dataset.category = link.dataset.type;
  const template = find('#product-template');
  const details = find('#details');
  const bar = find('.category-tools');
  const counter = find('.counter');
  const cards = [];
  const headerPhone = find('.header-tools .tel');
  const strips = [find('.gallery-photos', details), find('.gallery-photos', zoom)];

  const look = find('.look', details);
  const buttons = find('.photo-controls', details);
  const zoomButtons = buttons.cloneNode(true);
  find('.photo-stage', zoom).append(zoomButtons);

  let stepPhoto;
  for (const group of [buttons, zoomButtons]) {
    find('.prev-photo', group).onclick = () => stepPhoto(-1);
    find('.next-photo', group).onclick = () => stepPhoto(1);
  }

  function navigate(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') stepPhoto(-1);
    if (event.key === 'ArrowRight') stepPhoto(1);
  }
  details.addEventListener('keydown', navigate);
  zoom.addEventListener('keydown', navigate);

  photoGestures(look, delta => stepPhoto(delta));
  photoGestures(zoomView, delta => stepPhoto(delta));

  function centerThumb(strip) {
    const thumb = find('[aria-pressed=true]', strip);
    if (!thumb || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({
      left: thumb.offsetLeft + (thumb.offsetWidth - strip.clientWidth) / 2,
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    });
  }
  zoom.addEventListener('close', () => centerThumb(strips[0]));

  function showPhotos(model) {
    const views = modelViews(model);
    let active;
    function select(index) {
      const next = (index + views.length) % views.length;
      if (next === active) return;
      const direction = active == null ? 0 : Math.sign(index - active);
      active = next;
      const view = views[active];
      renderView(find('.photo', look), view);
      const position = view.label + ', ' + (active + 1) + ' из ' + views.length;
      for (const group of [buttons, zoomButtons]) find('.photo-status', group).textContent = position;
      if (zoom.open) {
        renderView(find('.photo', zoomView), view);
        setZoom(false);
      }
      look.setAttribute('aria-label', 'Увеличить «' + model.name + '». ' + view.label);
      for (const strip of strips) {
        for (const thumb of strip.children) {
          thumb.setAttribute('aria-pressed', thumb === strip.children[active]);
        }
      }
      centerThumb(strips[zoom.open ? 1 : 0]);
      if (direction && !reducedMotion.matches) {
        const photo = find('.photo', zoom.open ? zoomView : look);
        photo.animate([
          {opacity:.55, translate: (direction * 18) + 'px 0'},
          {opacity:1, translate:'0 0'}
        ], {duration:160, easing:'ease-out'});
      }
    }
    for (const group of [buttons, zoomButtons]) group.hidden = views.length < 2;
    for (const strip of strips) {
      strip.replaceChildren();
      strip.hidden = views.length < 2;
      views.forEach((view, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', view.label + ', ' + (index + 1) + ' из ' + views.length);
        const photo = document.createElement('span');
        renderView(photo, view, true);
        button.append(photo);
        button.onclick = () => select(index);
        strip.append(button);
      });
    }
    stepPhoto = delta => select(active + delta);
    select(0);
  }

  function fillModel(root, model) {
    const {id, name, stone, shape, feature} = model;
    find('h2', root).textContent = name;
    find('.code', root).textContent = 'Модель ПВ-' + id;
    if (root !== details) renderView(find('.photo', root), modelViews(model)[0], !!model.render);
    const specs = find('.specs', root);
    specs.replaceChildren();
    for (const [label, value] of [['Материал', stone], ['Форма', shape], ['Особенности', feature]]) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      specs.append(row);
    }
    const price = find('[data-contact]', root);
    price.dataset.contact = id;
    price.dataset.name = name;
    price.setAttribute('aria-label', price.textContent + ' модели «' + name + '»');
  }

  function showModel(model, event) {
    fillModel(details, model);
    showPhotos(model);
    find('.description', details).textContent = model.description;
    find('.design', details).textContent = model.design;
    showDimensions(details, model, link.dataset.type);
    look.onclick = click => {
      openZoom(model.name + ' · ПВ-' + model.id, find('.photo', look).cloneNode(true), click);
      centerThumb(strips[1]);
    };
    showDialog(details, event);
    centerThumb(strips[0]);
  }
  find('.back-list', details).onclick = () => details.close();

  // Отдельная ссылка на модель сохраняет возможность вернуться к текущей карточке.
  function syncModel() {
    const model = items.find(item => location.hash === '#model-' + encodeURIComponent(item.id));
    if (model) {
      showModel(model);
    } else if (details.open) {
      if (zoom.open) zoom.close();
      if (consult.open) consult.close();
      details.close();
    }
  }
  window.addEventListener('popstate', syncModel);
  details.addEventListener('close', () => {
    if (!location.hash.startsWith('#model-')) return;
    if (history.state?.fromFeed) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  });

  function goToCard(index) {
    const card = cards[index];
    const top = card.getBoundingClientRect().top + scrollY - bar.offsetHeight - 14;
    window.scrollTo(0, top);
    find('.open-model', card).focus({preventScroll:true});
  }
  const mobile = matchMedia('(max-width:760px), (pointer:coarse)');
  items.forEach(model => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.id = 'pv-' + model.id;
    fillModel(card, model);
    for (const button of card.querySelectorAll('.picture, .open-model')) {
      button.href = '#model-' + model.id;
      button.setAttribute('aria-label', 'Подробнее о модели «' + model.name + '»');
    }
    card.onclick = event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const control = event.target.closest('a,button');
      if (control && !control.matches('.picture,.open-model')) return;
      if (!control && (!mobile.matches || !getSelection().isCollapsed)) return;
      event.preventDefault();
      history.pushState({fromFeed:true}, '', find('.open-model', card).hash);
      showModel(model, event);
    };
    cards.push(card);
    feed.append(card);
  });
  const initial = items.findIndex(model => location.hash === '#model-' + encodeURIComponent(model.id));
  if (initial !== -1) {
    goToCard(initial);
    syncModel();
  }

  function updateCounter() {
    bar.classList.toggle('show-phone', headerPhone.getBoundingClientRect().bottom < headerPhone.offsetHeight / 2);
    const boundary = Math.max(bar.getBoundingClientRect().bottom + 1, Math.min(innerHeight * 0.42, 380));
    let at = cards.findIndex(card => card.getBoundingClientRect().bottom > boundary);
    if (at === -1) at = cards.length - 1;
    const label = (at + 1) + ' из ' + cards.length;
    if (counter.textContent !== label) {
      counter.textContent = label;
      bar.style.setProperty('--progress', (at + 1) / cards.length * 100 + '%');
    }
  }
  window.addEventListener('scroll', updateCounter, {passive:true});
  window.addEventListener('resize', updateCounter);
  window.addEventListener('pageshow', updateCounter);
  updateCounter();
}

if (find('#feed')) mountCatalog();
else photoGestures(zoomView);
