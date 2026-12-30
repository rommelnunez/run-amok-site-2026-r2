// Stand-in posts. A connected feed would replace this array with {image, link} records.
const profile = 'https://www.instagram.com/runamokfilm/';
const assets = '../assets/bts/';
const posts = [
  ['bts-img-0311'], ['2258171977'], ['bts-dsc7699'], ['run-amok-99'], ['lesff-groupphoto'], ['2258172578'],
  ['bts-1'], ['img-6856', 'low'], ['run-amok-24'], ['bts-dsc7650'], ['run-amok-117'], ['run-amok-102'],
].map(([name, crop = '']) => ({image:`${assets}${name}.avif`, link:profile, crop}));

const postLink = (post, number) => `<a class="post" href="${post.link}" target="_blank" rel="noopener noreferrer" aria-label="Open post ${number + 1} on Instagram"><img src="${post.image}" data-crop="${post.crop}" alt="" decoding="async"></a>`;
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

all('.option').forEach(option => {
  const title = `${option.id.slice(1)}. ${option.dataset.name}`;
  option.insertAdjacentHTML('afterbegin', `<h2>${title}</h2>`);
  $('.jump').insertAdjacentHTML('beforeend', `<a href="#${option.id}">${title}</a>`);
});
all('a.follow').forEach(link => { link.innerHTML = '<svg class="ig-icon" aria-hidden="true"><use href="#ig"/></svg>Follow @runamokfilm'; });
all('a.ig').forEach(link => Object.assign(link, {href:profile, target:'_blank', rel:'noopener noreferrer'}));
// The second copy makes the loop seamless and is hidden from assistive technology.
const run = posts.map(postLink).join('');
$('.strip-track').innerHTML = `<div class="strip-set">${run}</div><div class="strip-set" aria-hidden="true" inert>${run}</div>`;

$('.giant-word').innerHTML = [...'@runamokfilm'].map(letter => `<span>${letter}</span>`).join('');
all('.giant-word span').forEach((letter, i) => letter.style.setProperty('--photo', `url("${new URL(posts[i % posts.length].image, location.href)}")`));

const print = $('.instant-print');
let printed = 0;
function showPrint(index) {
  printed = index % posts.length;
  const image = print.querySelector('img');
  image.src = posts[printed].image;
  image.dataset.crop = posts[printed].crop;
  print.classList.remove('printing');
  void print.offsetWidth;
  print.classList.add('printing');
}
$('.instant-body').addEventListener('click', () => showPrint(printed + 1));
showPrint(0);
