const hero = document.querySelector('.hero');
const menu = document.querySelector('.menu-toggle');
const bar = document.querySelector('.bottom-nav');
const navLinks = [...bar.querySelectorAll('a[href^="#"]')];
// Editable content lives in content/*.json and is managed in Pages CMS (see .pages.yml).
// Paths saved by the CMS start with "/"; the site is served from a subfolder, so they load relative.
const asset = path => String(path ?? '').replace(/^\/+/, '');
const safeURL = value => /^https?:\/\//i.test(String(value ?? '').trim()) ? String(value).trim() : '';
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const loadContent = name => fetch(`content/${name}.json`, {cache:'no-cache'}).then(response => {
  if (!response.ok) throw new Error(`content/${name}.json: ${response.status}`);
  return response.json();
});
let sections = [];
function refreshSections() { sections = [...document.querySelectorAll('main > section:not([hidden])')]; }
refreshSections();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactNavigation = matchMedia('(max-width: 960px)');
const bottomLinks = bar.querySelector('.bottom-links');
function setMenuOpen(open) {
  menu.setAttribute('aria-expanded', String(open));
  bar.dataset.open = String(open);
  bottomLinks.inert = compactNavigation.matches && !open;
}
compactNavigation.addEventListener('change', () => setMenuOpen(false));
setMenuOpen(false);
menu.addEventListener('click', () => setMenuOpen(bar.dataset.open !== 'true'));
document.addEventListener('pointerdown', event => { if (!bar.contains(event.target)) setMenuOpen(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && bar.dataset.open === 'true') { setMenuOpen(false); menu.focus(); }
});
// Keep anchors in browser history and scroll directly to each section.
document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const id = link.hash.slice(1);
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  setMenuOpen(false);
  const top = Math.max(0, scrollY + target.getBoundingClientRect().top);
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  if (id === 'notify') {
    setEnvelopeMode('address');
    centerEnvelope();
    return;
  }
  if (id === 'more') setEnvelopeMode('closed', false);
  target.focus({preventScroll:true});
  window.scrollTo({top, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
}));
function readCurrentSection() {
  let current = 'home';
  const threshold = 55;
  for (const section of sections) if (section.getBoundingClientRect().top <= threshold) current = section.id;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections.at(-1).id;
  if (current === 'film') return 'cast';
  return current;
}
function updateNavigation(current) {
  if (document.body.dataset.section === current) return;
  document.body.dataset.section = current;
  navLinks.forEach(link => {
    if (link.hash === '#'+current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
const revealTrigger = document.querySelector('.reveal-trigger');
const trailerControls = document.querySelector('.trailer-controls');
const trailerClose = document.querySelector('.trailer-close');
const trailerReveal = document.querySelector('.trailer-reveal');
const trailerVideo = document.querySelector('.trailer-video');
const hoverPointer = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 701px)');
let pointerFrame = 0;
let pointerTarget = null;
let portalFrame = 0;
let closeTimer = 0;
let revealDrag = null;
let suppressRevealClick = false;
function canReveal() { return !['opening', 'open', 'closing'].includes(hero.dataset.reveal); }
function cancelRevealHover() {
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  pointerTarget = null;
  if (canReveal()) hero.dataset.reveal = '';
}
// The play button and window track the cursor directly, once per frame, with no easing.
function followPointer() {
  pointerFrame = 0;
  if (!canReveal() || !pointerTarget) return;
  hero.style.setProperty('--pointer-x', `${pointerTarget.x}px`);
  hero.style.setProperty('--pointer-y', `${pointerTarget.y}px`);
  if (hero.dataset.reveal !== 'hover') hero.dataset.reveal = 'hover';
}
hero.addEventListener('pointermove', event => {
  if (revealDrag || !canReveal() || event.pointerType === 'touch' || !hoverPointer.matches || reducedMotion.matches) return;
  if (event.target.closest('a')) { cancelRevealHover(); return; }
  const bounds = hero.getBoundingClientRect();
  pointerTarget = {x: event.clientX - bounds.left, y: event.clientY - bounds.top};
  if (!pointerFrame) pointerFrame = requestAnimationFrame(followPointer);
});
hero.addEventListener('pointerleave',()=>{ if (!revealDrag) cancelRevealHover(); });
window.addEventListener('resize',()=>{
  if (!canReveal()) return;
  hero.style.removeProperty('--pointer-x');
  hero.style.removeProperty('--pointer-y');
  cancelRevealHover();
});
bar.addEventListener('pointerenter',cancelRevealHover);
function finishClosingTrailer() {
  if (hero.dataset.reveal !== 'closing') return;
  clearTimeout(closeTimer);
  hero.dataset.reveal = '';
  trailerControls.hidden = true;
  trailerControls.removeAttribute('aria-modal');
  bar.inert = false;
  sections.filter(section=>section!==hero).forEach(section=>section.inert=false);
  revealTrigger.focus({preventScroll:true});
}
function closeTrailer() {
  if (canReveal() || hero.dataset.reveal === 'closing') return;
  const wasOpening = hero.dataset.reveal === 'opening';
  cancelAnimationFrame(portalFrame);
  trailerVideo.src = 'about:blank';
  hero.dataset.reveal = 'closing';
  if (reducedMotion.matches || wasOpening) finishClosingTrailer();
  else closeTimer = setTimeout(finishClosingTrailer, 700);
}
trailerReveal.addEventListener('transitionend', event => {
  if (event.target === trailerReveal && event.propertyName === 'clip-path') finishClosingTrailer();
});
// Capture only gestures that begin on the circle; the rest of the page scrolls normally.
revealTrigger.addEventListener('pointerdown', event => {
  if (!canReveal() || !event.isPrimary || event.button !== 0) return;
  if (event.pointerType === 'mouse' && hoverPointer.matches) return;
  suppressRevealClick = false;
  cancelRevealHover();
  const bounds = hero.getBoundingClientRect();
  const target = revealTrigger.getBoundingClientRect();
  revealDrag = {id:event.pointerId, startX:event.clientX, startY:event.clientY,
    x:target.left + target.width / 2 - bounds.left,
    y:target.top + target.height / 2 - bounds.top, moved:false};
  revealTrigger.setPointerCapture(event.pointerId);
});
revealTrigger.addEventListener('pointermove', event => {
  if (!revealDrag || event.pointerId !== revealDrag.id) return;
  const dx = event.clientX - revealDrag.startX, dy = event.clientY - revealDrag.startY;
  if (!revealDrag.moved && Math.hypot(dx,dy) < 8) return;
  revealDrag.moved = true;
  hero.dataset.dragging = 'true';
  const bounds = hero.getBoundingClientRect();
  const radius = revealTrigger.getBoundingClientRect().width / 2;
  const x = Math.max(radius,Math.min(bounds.width-radius,revealDrag.x+dx));
  const y = Math.max(radius,Math.min(bounds.height-radius,revealDrag.y+dy));
  hero.style.setProperty('--pointer-x', `${x}px`);
  hero.style.setProperty('--pointer-y', `${y}px`);
});
function endRevealDrag(event) {
  if (!revealDrag || (event && event.pointerId !== revealDrag.id)) return;
  const {id,moved} = revealDrag;
  suppressRevealClick = moved || event?.type === 'pointercancel';
  revealDrag = null;
  delete hero.dataset.dragging;
  if (revealTrigger.hasPointerCapture(id)) revealTrigger.releasePointerCapture(id);
}
revealTrigger.addEventListener('pointerup',endRevealDrag);
revealTrigger.addEventListener('pointercancel',endRevealDrag);
revealTrigger.addEventListener('lostpointercapture',endRevealDrag);
window.addEventListener('resize',()=>endRevealDrag());
revealTrigger.addEventListener('dragstart',event=>event.preventDefault());
revealTrigger.addEventListener('click', event => {
  if (suppressRevealClick && event.detail !== 0) {
    suppressRevealClick = false;
    event.preventDefault();
    return;
  }
  suppressRevealClick = false;
  if (!canReveal()) return;
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  const origin = revealTrigger.getBoundingClientRect();
  hero.style.setProperty('--portal-x', `${origin.left + origin.width / 2}px`);
  hero.style.setProperty('--portal-y', `${origin.top + origin.height / 2}px`);
  hero.dataset.reveal = reducedMotion.matches ? 'open' : 'opening';
  trailerControls.hidden = false;
  trailerControls.setAttribute('role','dialog');
  trailerControls.setAttribute('aria-modal','true');
  trailerVideo.src = trailerVideo.dataset.src;
  bar.inert = true;
  sections.filter(section=>section!==hero).forEach(section=>section.inert=true);
  trailerClose.focus({preventScroll:true});
  if (!reducedMotion.matches) portalFrame = requestAnimationFrame(() => {
    portalFrame = requestAnimationFrame(() => { if (hero.dataset.reveal === 'opening') hero.dataset.reveal = 'open'; });
  });
});
trailerClose.addEventListener('click',()=>closeTrailer());
document.addEventListener('keydown',event=>{
  if (canReveal()) return;
  if (event.key === 'Escape') closeTrailer();
  // Tab moves between the close button and the player; keys pressed inside the player stay with YouTube.
  if (event.key === 'Tab') { event.preventDefault(); (document.activeElement === trailerClose ? trailerVideo : trailerClose).focus(); }
});
// Tap opens the trailer; dragging the circle repositions it without opening it.
// Screenings come from content/screenings.json. Each entry's `starts` is the venue's local date and time.
const screeningsCopy = document.querySelector('.screenings');
const cityFilter = document.querySelector('#screening-city');
const specialFilter = document.querySelector('#screening-special');
const screeningDates = document.querySelector('#screening-dates');
const screeningSizeGuide = document.querySelector('.screening-size-guide');
let upcomingScreenings = [];
let firstScreeningDate;
let screeningWeeks = 1;
let screeningWeek = 0;
let screeningDay = '';
let renderedScreeningWeek = -1;
let specialOnly = false;
const pad = value => String(value).padStart(2, '0');
const dayKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
function parseScreening(item) {
  const match = String(item?.starts ?? '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!match || !item.venue) return null;
  const [, year, month, day, hour = '0', minute = '0'] = match;
  return {
    day: `${year}-${month}-${day}`,
    date: new Date(Number(year), Number(month) - 1, Number(day)),
    minutes: Number(hour) * 60 + Number(minute),
    venue: String(item.venue),
    city: String(item.city ?? ''),
    tickets: safeURL(item.tickets),
    note: String(item.note ?? ''),
    special: Boolean(item.qa),
  };
}
function formatTime(minutes) {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${pad(minutes % 60)} ${hour < 12 ? 'am' : 'pm'}`;
}
function groupScreenings(items) {
  const venues = new Map();
  items.forEach(item => {
    const key = `${item.city}::${item.venue}`;
    if (!venues.has(key)) venues.set(key, { city: item.city, venue: item.venue, shows: [] });
    venues.get(key).shows.push(item);
  });
  return [...venues.values()].map(group => ({ ...group, shows: group.shows.sort((a, b) => a.minutes - b.minutes) }));
}
function showtimeMarkup(item) {
  const time = formatTime(item.minutes);
  const inner = `<time>${time}</time>${item.special ? '<span class="screening-tag">Q&amp;A</span>' : ''}${item.note ? `<span class="screening-note">${escapeHTML(item.note)}</span>` : ''}`;
  if (!item.tickets) return `<li><span class="showtime-chip" title="Tickets not yet available">${inner}</span></li>`;
  const label = `Tickets for ${time}${item.special ? ' with Q&A' : ''} at ${item.venue} (opens in a new tab)`;
  return `<li><a class="showtime-chip" href="${escapeHTML(item.tickets)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(label)}">${inner}</a></li>`;
}
function screeningResultsMarkup(matches) {
  return matches.length ? groupScreenings(matches).map(group => `<article class="screening-theater"><h3>${escapeHTML(group.venue)}</h3>${group.city ? `<p class="theater-location">${escapeHTML(group.city)}</p>` : ''}<ul class="showtime-list">${group.shows.map(showtimeMarkup).join('')}</ul></article>`).join('') : '<p class="screening-empty">No screenings found. Try another date or location.</p>';
}
function screeningMonthLabel(days) {
  const month = date => date.toLocaleDateString('en-US', {month: 'long'});
  const [first, last] = [days[0], days.at(-1)];
  if (first.getFullYear() !== last.getFullYear()) return `${month(first)} ${first.getFullYear()} – ${month(last)} ${last.getFullYear()}`;
  return first.getMonth() === last.getMonth() ? `${month(first)} ${first.getFullYear()}` : `${month(first)} – ${month(last)} ${last.getFullYear()}`;
}
function screeningWeekDays(week) {
  return Array.from({length: 7}, (_, index) => addDays(firstScreeningDate, week * 7 + index));
}
// Week buttons skip weeks with no screenings.
function screeningWeekHasShows(week) {
  const days = screeningWeekDays(week).map(dayKey);
  return upcomingScreenings.some(item => days.includes(item.day));
}
function nearbyScreeningWeek(step) {
  for (let week = screeningWeek + step; week >= 0 && week < screeningWeeks; week += step) if (screeningWeekHasShows(week)) return week;
  return -1;
}
function selectScreeningWeek(week) {
  screeningWeek = Math.max(0, Math.min(screeningWeeks - 1, week));
  const days = screeningWeekDays(screeningWeek).map(dayKey);
  screeningDay = days.find(day => upcomingScreenings.some(item => item.day === day)) ?? days[0];
  renderScreenings();
}
function renderScreenings() {
  const days = screeningWeekDays(screeningWeek);
  if (renderedScreeningWeek !== screeningWeek) {
    screeningDates.innerHTML = days.map(date => {
      const key = dayKey(date);
      const weekday = date.toLocaleDateString('en-US', {weekday: 'short'});
      const label = date.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'});
      const hasShows = upcomingScreenings.some(item => item.day === key);
      return `<button type="button" data-day="${key}" data-has-shows="${hasShows}" aria-pressed="false" aria-label="${label}"><span>${weekday}</span><strong>${date.getDate()}</strong></button>`;
    }).join('');
    document.querySelector('#calendar-month').textContent = screeningMonthLabel(days);
    renderedScreeningWeek = screeningWeek;
  }
  screeningDates.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.day === screeningDay));
  });
  document.querySelector('#week-prev').disabled = nearbyScreeningWeek(-1) < 0;
  document.querySelector('#week-next').disabled = nearbyScreeningWeek(1) < 0;
  const matches = upcomingScreenings.filter(item => item.day === screeningDay && (cityFilter.value === 'all' || item.city === cityFilter.value) && (!specialOnly || item.special));
  document.querySelector('#screening-results').innerHTML = screeningResultsMarkup(matches);
}
function mountScreenings(list) {
  const today = dayKey(new Date());
  upcomingScreenings = (Array.isArray(list) ? list : []).map(parseScreening).filter(item => item && item.day >= today)
    .sort((a, b) => a.day.localeCompare(b.day) || a.minutes - b.minutes);
  const empty = upcomingScreenings.length === 0;
  screeningsCopy.querySelectorAll('.calendar-heading, .date-strip, .screening-filters, .screening-results-frame').forEach(part => { part.hidden = empty; });
  screeningsCopy.querySelector('.screenings-soon').hidden = !empty;
  if (empty) return;
  firstScreeningDate = upcomingScreenings[0].date;
  const span = Math.round((upcomingScreenings.at(-1).date - firstScreeningDate) / 864e5);
  screeningWeeks = Math.floor(span / 7) + 1;
  const cities = [...new Set(upcomingScreenings.map(item => item.city).filter(Boolean))].sort();
  cityFilter.replaceChildren(new Option('All locations', 'all'), ...cities.map(city => new Option(city, city)));
  cityFilter.closest('label').hidden = cities.length < 2;
  specialFilter.hidden = !upcomingScreenings.some(item => item.special);
  // Intrinsic sizing keeps all dates/filters at the tallest day's natural height.
  // CSS lays these non-interactive guides over one another, including on mobile.
  screeningSizeGuide.replaceChildren(...[...new Set(upcomingScreenings.map(item => item.day))].map(day => {
    const guide = document.createElement('div');
    guide.innerHTML = screeningResultsMarkup(upcomingScreenings.filter(item => item.day === day));
    return guide;
  }));
  renderedScreeningWeek = -1;
  selectScreeningWeek(0);
}
screeningDates.addEventListener('click', event => {
  const button = event.target.closest('[data-day]');
  if (!button) return;
  screeningDay = button.dataset.day;
  renderScreenings();
  screeningDates.querySelector(`[data-day="${screeningDay}"]`).focus({preventScroll:true});
});
document.querySelector('#week-prev').addEventListener('click', () => selectScreeningWeek(nearbyScreeningWeek(-1)));
document.querySelector('#week-next').addEventListener('click', () => selectScreeningWeek(nearbyScreeningWeek(1)));
cityFilter.addEventListener('change', renderScreenings);
specialFilter.addEventListener('click', () => { specialOnly = !specialOnly; specialFilter.setAttribute('aria-pressed',String(specialOnly)); renderScreenings(); });

// Let a desktop mouse drag the cast row while touch and keyboard scrolling stay native.
const castRow = document.querySelector('#cast-row');
let castDrag;
let suppressCastClick = false;
castRow.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  castDrag = {pointer:event.pointerId, x:event.clientX, y:event.clientY, scroll:castRow.scrollLeft, dragging:false};
});
castRow.addEventListener('pointermove', event => {
  if (event.pointerId !== castDrag?.pointer) return;
  const deltaX = castDrag.x - event.clientX;
  const deltaY = castDrag.y - event.clientY;
  if (!castDrag.dragging && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
    castDrag.dragging = true;
    castRow.setPointerCapture(event.pointerId);
    castRow.dataset.dragging = 'true';
  }
  if (!castDrag.dragging) return;
  castRow.scrollLeft = castDrag.scroll + deltaX;
});
castRow.addEventListener('pointerup', event => {
  if (event.pointerId !== castDrag?.pointer) return;
  if (castDrag.dragging) {
    suppressCastClick = true;
    delete castRow.dataset.dragging;
    setTimeout(() => { suppressCastClick = false; }, 0);
    castRow.releasePointerCapture(event.pointerId);
  }
  castDrag = undefined;
});
castRow.addEventListener('pointercancel', () => {
  castDrag = undefined;
  delete castRow.dataset.dragging;
});
castRow.addEventListener('lostpointercapture', () => { delete castRow.dataset.dragging; });
// Name tag: a mouse hover or keyboard focus shows a person's tag; a click or tap selects
// them, and the tag returns to the selection (or hides) when the preview ends. Names come
// from each button's own hidden copy.
const castStage = castRow.querySelector('.cast-stage');
const castTag = castRow.querySelector('[data-cast-tag]');
const castTagName = castTag.querySelector('[data-cast-tag-name]');
const castTagRole = castTag.querySelector('[data-cast-tag-role]');
const castPeople = [...castRow.querySelectorAll('.cast-person button')];
function showCastTag(button) {
  const copy = button.querySelector('.cast-person-name');
  castTagName.textContent = copy.firstChild.textContent.trim();
  castTagRole.textContent = copy.querySelector('.cast-person-role').textContent;
  placeCastTag(button);
  castTag.dataset.shown = 'true';
}
// Centre the tag under the person, but keep it inside the visible row when they are near an
// edge. While the phone stage pans with the scroll, the tag stays at the row's middle instead:
// CSS cancels the pan where it drives it, otherwise the tag follows the row's scrollLeft.
function placeCastTag(button) {
  let center;
  if (castScrollLinked.matches) {
    center = (castPanInCss ? 0 : castRow.scrollLeft) + castRow.clientWidth / 2;
  } else {
    const stage = castStage.getBoundingClientRect();
    const person = button.getBoundingClientRect();
    const view = castRow.getBoundingClientRect();
    const half = castTag.offsetWidth / 2 + 4;
    center = Math.min(Math.max(person.left + person.width / 2, view.left + half), view.right - half) - stage.left;
  }
  castTag.style.setProperty('--tag-x', `${center / castStage.offsetWidth * 100}%`);
}
function restoreCastTag() {
  const selected = castPeople.find(person => person.getAttribute('aria-pressed') === 'true');
  if (selected) showCastTag(selected);
  else castTag.dataset.shown = 'false';
}
castRow.addEventListener('pointerover', event => {
  const button = event.target.closest('.cast-person button');
  if (event.pointerType === 'mouse' && button && !castDrag?.dragging) showCastTag(button);
});
// Moving off a person, into a gap or off the row, hands the tag back to the selection.
castRow.addEventListener('pointerout', event => {
  if (event.pointerType === 'mouse' && !event.relatedTarget?.closest?.('.cast-person button')) restoreCastTag();
});
castRow.addEventListener('focusin', event => {
  const button = event.target.closest('.cast-person button');
  if (button) showCastTag(button);
});
castRow.addEventListener('focusout', event => { if (!castRow.contains(event.relatedTarget)) restoreCastTag(); });
castRow.addEventListener('click', event => {
  if (suppressCastClick) { event.preventDefault(); event.stopPropagation(); return; }
  const button = event.target.closest('.cast-person button');
  if (button) selectCastPerson(button);
});
function selectCastPerson(button) {
  castPeople.forEach(person => person.setAttribute('aria-pressed', String(person === button)));
  showCastTag(button);
}
castRow.addEventListener('dragstart', event => event.preventDefault());
// On phones, vertical page scrolling pans the pinned cast stage. Scrolling stays native.
// Browsers with scroll-driven animations pan it in CSS (styles.css); this script is the fallback.
const castSection = document.querySelector('#cast');
const castPanInCss = CSS.supports('animation-timeline: view()');
const castScrollLinked = matchMedia('(max-width: 700px) and (prefers-reduced-motion: no-preference)');
function syncCastScrollLink() {
  castSection.dataset.scrollLinked = String(castScrollLinked.matches);
  updateCastPan();
}
function updateCastPan() {
  if (!castScrollLinked.matches) return;
  const box = castSection.getBoundingClientRect();
  const travel = box.height - innerHeight;
  const progress = travel > 0 ? Math.min(1, Math.max(0, -box.top / travel)) : 0;
  if (!castPanInCss) castRow.scrollLeft = progress * (castRow.scrollWidth - castRow.clientWidth);
  selectCastAtProgress(progress);
  if (!castPanInCss) placeCastTag();
}
// As the phone stage pans, select the cast member the scroll has reached, sweeping from the
// first to the last across the pin so everyone gets a turn.
function selectCastAtProgress(progress) {
  const centers = castPeople.map(person => { const rect = person.getBoundingClientRect(); return rect.left + rect.width / 2; });
  const target = centers[0] + progress * (centers.at(-1) - centers[0]);
  let nearest = 0;
  centers.forEach((center, index) => { if (Math.abs(center - target) < Math.abs(centers[nearest] - target)) nearest = index; });
  if (castPeople[nearest].getAttribute('aria-pressed') !== 'true') selectCastPerson(castPeople[nearest]);
}
castScrollLinked.addEventListener('change', syncCastScrollLink);
syncCastScrollLink();

const photoStack = document.querySelector('.photo-stack');
const notifySection = document.querySelector('.notify-section');
// Touch screens: the keyboard opens only on a direct tap, and while the envelope is still growing the browser scrolls to the wrong spot. There, opening focuses the form itself (no keyboard) and the visitor taps the field.
const touchScreen = matchMedia('(hover: none) and (pointer: coarse)');
const envelope = notifySection.querySelector('.envelope');
const openEnvelope = document.querySelector('#envelope-open');
const closeEnvelope = document.querySelector('#envelope-close');
const newsletterForm = document.querySelector('#newsletter-form');
const newsletterEmail = document.querySelector('#newsletter-email');
const newsletterStatus = document.querySelector('#newsletter-status');
function setEnvelopeMode(mode, focus = true) {
  notifySection.dataset.mode = mode;
  const isClosed = mode === 'closed';
  openEnvelope.hidden = !isClosed;
  openEnvelope.setAttribute('aria-expanded', String(!isClosed));
  closeEnvelope.hidden = isClosed;
  newsletterForm.hidden = mode !== 'address';
  if (mode !== 'sent') newsletterStatus.replaceChildren();
  if (focus) {
    if (mode === 'address') (touchScreen.matches ? newsletterForm : newsletterEmail).focus({preventScroll:true});
    else if (isClosed) openEnvelope.focus({preventScroll:true});
    else closeEnvelope.focus({preventScroll:true});
  }
  scheduleScrollUpdate();
}
function centerEnvelope(behavior = reducedMotion.matches ? 'instant' : 'smooth') {
  const card = envelope.getBoundingClientRect();
  window.scrollTo({top: scrollY + card.top + card.height * .5 - innerHeight * .5, behavior});
}
openEnvelope.addEventListener('click', () => {
  setEnvelopeMode('address');
  centerEnvelope();
});
closeEnvelope.addEventListener('click', () => {
  setEnvelopeMode('closed');
});
envelope.addEventListener('keydown', event => {
  if (event.key === 'Escape' && notifySection.dataset.mode !== 'closed') closeEnvelope.click();
});
const newsletterError = document.querySelector('#newsletter-error');
const newsletterSubmit = newsletterForm.querySelector('button[type="submit"]');
function showNewsletterSent(note) {
  newsletterForm.reset();
  const heading = document.createElement('strong');
  heading.textContent = 'Thanks for signing up!';
  const detail = document.createElement('small');
  detail.textContent = note || '';
  newsletterStatus.replaceChildren(heading, ...(note ? [detail] : []));
  setEnvelopeMode('sent');
}
// Signups go to the Resend worker named in data-endpoint. Without one the form stays a local simulation.
newsletterForm.addEventListener('submit', async event => {
  event.preventDefault();
  const endpoint = newsletterForm.dataset.endpoint;
  if (!endpoint) { showNewsletterSent('This signup was simulated.'); return; }
  if (newsletterForm.getAttribute('aria-busy') === 'true') return;
  newsletterError.hidden = true;
  newsletterForm.setAttribute('aria-busy', 'true');
  newsletterSubmit.disabled = true;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email: newsletterEmail.value, website: newsletterForm.elements.website.value}),
    });
    if (response.ok) { showNewsletterSent(); return; }
    newsletterError.textContent = response.status === 422
      ? 'That email address doesn\u2019t look right. Please check it and try again.'
      : 'Something went wrong. Please try again in a moment.';
  } catch {
    newsletterError.textContent = 'Couldn\u2019t reach us. Check your connection and try again.';
  } finally {
    newsletterForm.removeAttribute('aria-busy');
    newsletterSubmit.disabled = false;
  }
  newsletterError.hidden = false;
  newsletterEmail.focus({preventScroll:true});
});
function restoreEnvelopeFromHash() {
  if (location.hash === '#notify') {
    if (notifySection.dataset.mode === 'closed') setEnvelopeMode('address', false);
    centerEnvelope('instant');
  } else if (location.hash === '#more') setEnvelopeMode('closed', false);
}
window.addEventListener('hashchange', restoreEnvelopeFromHash);
if (location.hash === '#notify') requestAnimationFrame(restoreEnvelopeFromHash);

function mountBehindTheScenes(photos) {
  photoStack.querySelector('.photo-fallback img').src = photos[0].src;
  // Import Three.js only once the photo section approaches the viewport.
  const photoObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    photoObserver.disconnect();
    import('./photo-stack.js?v=r3-cms-1')
      .then(({mountPhotoStack}) => mountPhotoStack(photoStack, reducedMotion, photos))
      .then(stack => mountPhotoViewer(stack, photos))
      .catch(error => console.error('Photo stack could not load.', error));
  }, {rootMargin:'700px'});
  photoObserver.observe(photoStack);
}

// Full-screen viewer: shows the cached print at once, then swaps in the full-resolution copy.
const photoZoom = document.querySelector('#photo-zoom');
const photoViewer = document.querySelector('#photo-viewer');
const viewerImage = photoViewer.querySelector('.viewer-image');
const viewerCaption = photoViewer.querySelector('.viewer-caption');
function mountPhotoViewer(stack, photos) {
  let index = 0;
  let swipe;
  const wrap = value => (value + photos.length) % photos.length;
  function show(next) {
    index = wrap(next);
    const photo = photos[index];
    viewerImage.src = photo.src;
    viewerImage.alt = photo.description;
    viewerCaption.textContent = [photo.caption, `Photo ${index + 1} of ${photos.length}`].filter(Boolean).join('. ') + '.';
    const full = new Image();
    full.src = photo.full;
    full.decode().then(() => {
      if (photos[index] === photo) viewerImage.src = photo.full;
    }, () => {});
    // Warm the neighbouring photos so stepping through stays sharp.
    [1, -1].forEach(offset => { new Image().src = photos[wrap(index + offset)].full; });
  }
  photoZoom.addEventListener('click', () => {
    show(stack.index);
    photoViewer.showModal();
  });
  photoViewer.addEventListener('close', () => {
    stack.show(index);
    photoZoom.focus({preventScroll:true});
  });
  photoViewer.querySelector('.viewer-close').addEventListener('click', () => photoViewer.close());
  photoViewer.querySelectorAll('.viewer-step').forEach(button => {
    button.addEventListener('click', () => show(index + Number(button.dataset.step)));
  });
  photoViewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  photoViewer.addEventListener('pointerdown', event => {
    if (event.isPrimary) swipe = {x:event.clientX, y:event.clientY};
  });
  photoViewer.addEventListener('pointerup', event => {
    if (!swipe || !event.isPrimary) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    // A tap on the dark surround closes the viewer.
    else if (Math.hypot(dx, dy) < 8 && (event.target === photoViewer || event.target.classList.contains('viewer-frame'))) photoViewer.close();
  });
  photoViewer.addEventListener('pointercancel', () => { swipe = undefined; });
  photoZoom.hidden = false;
}

// Press quotes: featured reviews lead; the rest sit under "More".
function pressQuoteMarkup(review) {
  const outlet = escapeHTML(review.outlet);
  const quote = escapeHTML(review.quote).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const logoClass = ['square', 'badge'].includes(review.logoStyle) ? ` class="press-logo--${review.logoStyle}"` : '';
  const mark = review.logo ? `<img${logoClass} src="${escapeHTML(asset(review.logo))}" alt="${outlet}" loading="lazy">` : `<span class="outlet-wordmark">${outlet}</span>`;
  const link = safeURL(review.link);
  const credit = link ? `<a href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer" aria-label="Read the full piece from ${outlet} (opens in a new tab)">${mark}</a>` : mark;
  return `<figure class="press-quote"><blockquote>“${quote}”</blockquote><figcaption>${credit}</figcaption></figure>`;
}
function renderPress(reviews) {
  const valid = (Array.isArray(reviews) ? reviews : []).filter(review => review?.quote && review?.outlet);
  document.querySelector('#press-featured').innerHTML = valid.filter(review => review.featured).map(pressQuoteMarkup).join('');
  const more = valid.filter(review => !review.featured);
  document.querySelector('#press-more').innerHTML = more.map(pressQuoteMarkup).join('');
  document.querySelector('.press-more').hidden = more.length === 0;
  return valid.length > 0;
}

// Section switches from content/sections.json. Screenings stay off unless switched on.
const sectionSwitches = {screenings:['screenings'], press:['press'], cast:['cast', 'film'], behindTheScenes:['more'], stayInTheLoop:['notify']};
function setSectionVisible(key, visible) {
  sectionSwitches[key].forEach(id => { document.getElementById(id).hidden = !visible; });
  bar.querySelectorAll(`a[href="#${sectionSwitches[key][0]}"]`).forEach(link => { link.hidden = !visible; });
}
Promise.allSettled(['sections', 'screenings', 'press', 'behind-the-scenes'].map(loadContent)).then(results => {
  const [switches, screenings, press, behindTheScenes] = results.map(result => {
    if (result.status === 'rejected') console.error('Content could not load.', result.reason);
    return result.value ?? {};
  });
  const on = key => switches[key] ?? key !== 'screenings';
  // CMS switch: captions stay available to screen readers when they are hidden on screen.
  const showCaptions = behindTheScenes.showCaptions === true;
  viewerCaption.classList.toggle('sr-only', !showCaptions);
  const photos = (behindTheScenes.photos ?? []).filter(item => item?.photo).map(item => {
    const src = asset(item.photo);
    return {src, full: src.replace(/(^|\/)assets\/bts\//, '$1assets/bts-full/'), caption: showCaptions ? String(item.caption || '') : '', description: String(item.caption || 'Behind the scenes on Run Amok')};
  });
  mountScreenings(screenings.screenings);
  setSectionVisible('screenings', on('screenings'));
  setSectionVisible('press', on('press') && renderPress(press.reviews));
  setSectionVisible('cast', on('cast'));
  setSectionVisible('behindTheScenes', on('behindTheScenes') && photos.length > 0);
  setSectionVisible('stayInTheLoop', on('stayInTheLoop'));
  if (on('behindTheScenes') && photos.length) mountBehindTheScenes(photos);
  refreshSections();
  scheduleScrollUpdate();
  // Sections above may have changed height, so settle a deep link once content is in place.
  if (location.hash.length > 1 && location.hash !== '#notify') document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
});

let scrollFrame = 0;
function scheduleScrollUpdate() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateNavigation(readCurrentSection());
    updateCastPan();
  });
}
window.addEventListener('scroll', scheduleScrollUpdate, {passive:true});
window.addEventListener('resize', scheduleScrollUpdate);
window.addEventListener('pageshow', scheduleScrollUpdate);
new ResizeObserver(scheduleScrollUpdate).observe(document.querySelector('main'));
reducedMotion.addEventListener('change', () => {
  cancelRevealHover();
  hero.style.removeProperty('--pointer-x');
  hero.style.removeProperty('--pointer-y');
  if (reducedMotion.matches) {
    if (hero.dataset.reveal === 'closing') finishClosingTrailer();
    if (hero.dataset.reveal === 'opening') hero.dataset.reveal = 'open';
  }
  scheduleScrollUpdate();
});
scheduleScrollUpdate();
