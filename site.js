const one = (query, within = document) => within.querySelector(query);
const all = (query, within = document) => Array.from(within.querySelectorAll(query));

function wireDialog(dialog, onExit) {
  const first = one('button', dialog);
  first.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', onExit);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const links = all('button:enabled, a[href]', dialog);
    const last = links.at(-1);
    const edge = event.shiftKey ? first : last;
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
}

const toggle = one('button.toggle');
const menu = one('#menu');
wireDialog(menu, () => {
  toggle.setAttribute('aria-expanded','false');
  toggle.focus({preventScroll:true});
});
toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded','true');
  menu.showModal();
  menu.scrollTop = 0;
  one('button', menu).focus({preventScroll:true});
});

const desktop = matchMedia('(min-width: 768px)');
const cover = one('.hero');
const heroImage = one('img[data-wide-alt]', cover);
if (heroImage) {
  const describe = () => {
    heroImage.alt = desktop.matches ? heroImage.dataset.wideAlt : heroImage.parentElement.dataset.alt;
  };
  desktop.addEventListener('change', describe);
  describe();
}

const handset = one('a.float');
function updateMasthead(bottom) {
  const past = bottom <= 0;
  one('header').classList.toggle('past-hero', past);
  handset.hidden = handset.inert = !past;
}
new IntersectionObserver(entries => {
  updateMasthead(entries.at(-1).boundingClientRect.bottom);
}, {threshold:[0,.001]}).observe(cover);
window.addEventListener('pageshow', event => {
  if (event.persisted) updateMasthead(cover.getBoundingClientRect().bottom);
});

document.documentElement.classList.add('js');
const titles = all('.preview .entry');
for (const item of titles) {
  const reveal = () => titles.forEach(entry => entry.classList.toggle('open', item === entry));
  item.addEventListener('pointerenter', reveal);
  item.addEventListener('focus', reveal);
}

const reel = one('.reel');
if (reel) {
  const bar = one('.controls', reel.parentElement);
  const [prev,next] = bar.children;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const turn = direction => {
    const stride = reel.children[1].offsetLeft - reel.firstElementChild.offsetLeft;
    reel.scrollBy({left:stride*direction,behavior:reduced.matches?'instant':'smooth'});
  };
  const sync = () => {
    prev.disabled = reel.scrollLeft <= 1;
    next.disabled = reel.scrollWidth - reel.scrollLeft - reel.clientWidth <= 1;
  };
  bar.hidden = false;
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  reel.addEventListener('scroll', sync, {passive:true});
  new ResizeObserver(sync).observe(reel);
}

const packed = all('.list li button');
if (packed.length) {
  const clear = one('.reset');
  for (const tick of packed) tick.addEventListener('click', () => {
    tick.ariaPressed = String(tick.ariaPressed !== 'true');
    clear.disabled = !packed.some(el => el.ariaPressed === 'true');
  });
  clear.addEventListener('click', () => {
    packed.forEach(tick => tick.ariaPressed = 'false');
    clear.disabled = true;
    packed[0].focus({preventScroll:true});
  });
}

const album = one('#album');
if (album) {
  const page = one('figure',album);
  const pages = all('.gallery figure');
  const buttons = all('.zoom');
  let index = 0;
  let focusBack;
  const putBack = () => {
    const photo = one('picture',page);
    if (photo) pages[index].prepend(photo);
  };
  const view = n => {
    putBack();
    index = (n + pages.length) % pages.length;
    const source = pages[index];
    page.prepend(one('picture',source));
    one('figcaption',page).textContent = one('figcaption',source).textContent;
  };
  wireDialog(album, () => {
    putBack();
    focusBack.focus({preventScroll:true});
  });
  buttons.forEach((button,i) => {
    button.hidden = false;
    button.addEventListener('click', () => {
      focusBack = button;
      view(i);
      album.showModal();
    });
  });
  const bar = one('.controls',album);
  bar.hidden = false;
  bar.firstElementChild.addEventListener('click', () => view(index-1));
  bar.lastElementChild.addEventListener('click', () => view(index+1));
  album.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') view(index-1);
    if (event.key === 'ArrowRight') view(index+1);
  });
}
