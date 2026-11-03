// ------------------------------------------------------------------
// Curseur en négatif : un rond qui suit la souris et inverse en
// niveaux de gris ce qu'il y a dessous (noir sur blanc, blanc sur noir).
// Sur le diaporama il devient une flèche gauche ou droite.
// Seulement avec une souris (pas sur écran tactile).
// ------------------------------------------------------------------
const cursor = document.createElement('div');
cursor.className = 'cursor';
cursor.setAttribute('aria-hidden', 'true');

if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.body.append(cursor);
  document.documentElement.classList.add('custom-cursor');

  document.addEventListener('mousemove', (event) => {
    // Une vidéo en grand ouverte passe au-dessus de tout : le curseur va dedans
    const host = document.querySelector('dialog[open]') || document.body;
    if (cursor.parentElement !== host) host.append(cursor);
    cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    const slider = event.target.closest('.slider, .zoom__stage');
    cursor.dataset.shape = !slider ? 'circle'
      : slider.classList.contains('slider--prev') ? 'left' : 'right';
    cursor.classList.add('is-visible');
  });
  // Caché quand la souris sort de la fenêtre
  document.documentElement.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });
}

// ------------------------------------------------------------------
// Bandeau « Curseur » (homepage) : règle la taille du rond.
// Réglage 0 = taille de base, chaque cran ajoute CURSOR_STEP px.
// Molette de la souris au-dessus du bandeau : WHEEL_STEP crans par tour de molette.
// Ne vaut que sur la homepage : une page projet reprend la taille de base.
// La taille revient à la base quand on recharge la page.
// ------------------------------------------------------------------
const CURSOR_SIZE = 30;  // taille de base du rond, en px
const CURSOR_STEP = 3;   // 0 -> 30 px, 100 -> 330 px
const WHEEL_STEP = 5;    // crans de la jauge par tour de molette (5 = 15 px)

const cursorPanel = document.querySelector('.cursor-panel');
const sizeRange = document.querySelector('#cursor-size');

function updateCursorSize() {
  const value = sizeRange && !overlay ? Number(sizeRange.value) : 0;
  cursor.style.setProperty('--cursor-size', `${CURSOR_SIZE + value * CURSOR_STEP}px`);
}

if (cursorPanel) {
  const output = cursorPanel.querySelector('output');

  sizeRange.addEventListener('input', () => {
    output.value = sizeRange.value;
    updateCursorSize();
  });

  // Molette vers le haut = plus grand, vers le bas = plus petit (la page ne défile pas)
  cursorPanel.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (event.deltaY === 0) return;
    sizeRange.value = Number(sizeRange.value) + (event.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP);
    sizeRange.dispatchEvent(new Event('input'));
  }, { passive: false });
}

// ------------------------------------------------------------------
// Bandeaux du bas (homepage) : chaque bouton .panel-toggle ouvre le
// bandeau nommé dans son aria-controls. Un seul ouvert à la fois.
// ------------------------------------------------------------------
const panelToggles = document.querySelectorAll('.panel-toggle');

panelToggles.forEach((toggle) => {
  const panel = document.getElementById(toggle.getAttribute('aria-controls'));
  toggle.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    panelToggles.forEach((other) => {
      document.getElementById(other.getAttribute('aria-controls')).classList.remove('is-open');
      other.setAttribute('aria-expanded', 'false');
    });
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
  });
});


// ------------------------------------------------------------------
// Vidéo en grand par-dessus le site, avec le son et les contrôles.
// Il suffit d'ajouter l'attribut data-lightbox sur une <video> de la page.
// ------------------------------------------------------------------
// Volume du lecteur à l'ouverture, de 0 (muet) à 1 (maximum)
const START_VOLUME = 0.5;

const lightbox = document.querySelector('.lightbox');

if (lightbox) {
  const bigVideo = lightbox.querySelector('.lightbox__video');
  let sourceVideo = null;

  document.querySelectorAll('video[data-lightbox]').forEach((video) => {
    video.addEventListener('click', () => {
      sourceVideo = video;
      video.pause();
      bigVideo.src = video.currentSrc || video.src;
      bigVideo.muted = false;
      bigVideo.volume = START_VOLUME;
      lightbox.showModal();
      document.documentElement.classList.add('lightbox-open');
      bigVideo.play().catch(() => {});
    });
  });

  // Fermer : bouton CLOSE, touche Échap, ou clic à côté de la vidéo
  lightbox.querySelector('.lightbox__close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox.addEventListener('close', () => {
    bigVideo.pause();
    bigVideo.removeAttribute('src');
    bigVideo.load();
    document.documentElement.classList.remove('lightbox-open');
    if (sourceVideo) sourceVideo.play().catch(() => {});
  });
}

// ------------------------------------------------------------------
// Diaporama : clic sur la moitié droite = image suivante (glisse vers
// la gauche), moitié gauche = précédente. Flèches du clavier et
// glissement du doigt aussi.
// ------------------------------------------------------------------
function initSliders(root) {
  root.querySelectorAll('.slider').forEach((slider) => {
    const track = slider.querySelector('.slider__track');
    const count = track.children.length;
    let index = 0;

    const go = (step) => {
      index = (index + step + count) % count;
      track.style.transform = `translateX(${-index * 100}%)`;
    };
    const onLeftHalf = (event) =>
      event.clientX - slider.getBoundingClientRect().left < slider.offsetWidth / 2;

    slider.addEventListener('click', (event) => go(onLeftHalf(event) ? -1 : 1));
    // Flèche gauche ou droite selon la moitié survolée (voir .slider--prev)
    slider.addEventListener('mousemove', (event) => {
      slider.classList.toggle('slider--prev', onLeftHalf(event));
    });
    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    });

    let touchX = null;
    slider.addEventListener('touchstart', (event) => {
      touchX = event.touches[0].clientX;
    }, { passive: true });
    slider.addEventListener('touchend', (event) => {
      const dx = event.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) {
        event.preventDefault(); // pas de clic en plus après le glissement
        go(dx < 0 ? 1 : -1);
      }
    });
  });
}

initSliders(document);

// ------------------------------------------------------------------
// Superposition quantique (page Projet MADE) : l'effet du logiciel.
// Chaque point est dessiné deux fois : une couche verte fixe dessous,
// une couche noire dessus. Quand la souris passe à moins de
// QUANTUM_RADIUS, le point noir s'écarte d'elle et laisse voir le vert,
// puis revient en douceur. Mêmes réglages « Force » et « Rayon
// d'influence » que dans le logiciel, en px.
// ------------------------------------------------------------------
const QUANTUM_FORCE = 40;      // écart maximum du point noir, en px
const QUANTUM_RADIUS = 300;    // rayon d'influence de la souris, en px
const QUANTUM_EASE = 0.14;     // vitesse à laquelle le point suit (0 à 1)
const QUANTUM_UNDER = 'rgb(0, 255, 0)'; // couleur de la couche du dessous
const QUANTUM_GAP = 0.524;     // espace entre deux points, par rapport au diamètre
const QUANTUM_LINE = 1.433;    // distance entre deux lignes, par rapport au diamètre

const pointer = { x: -1e4, y: -1e4 };
const resetPointer = () => { pointer.x = pointer.y = -1e4; };

document.addEventListener('pointermove', (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
document.documentElement.addEventListener('mouseleave', resetPointer);
// Au doigt : les points reviennent quand on lève le doigt
document.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'mouse') resetPointer();
});
document.addEventListener('pointercancel', resetPointer);

function initQuantum(root) {
  root.querySelectorAll('canvas.quantum').forEach((canvas) => {
    const ctx = canvas.getContext('2d');
    const rows = Number(canvas.dataset.rows);
    let dots = [];
    let size, pad, width, height;
    let running = false;

    // Place les points sur toute la largeur. Le canvas déborde de « pad »
    // tout autour pour que les copies des points du bord ne soient pas coupées.
    function layout() {
      const gridWidth = canvas.parentElement.clientWidth;
      if (!gridWidth) return;
      // Sur téléphone, deux fois moins de points par ligne
      const cols = Number(canvas.dataset.cols) / (matchMedia('(max-width: 800px)').matches ? 2 : 1);
      size = gridWidth / (cols + (cols - 1) * QUANTUM_GAP);
      pad = QUANTUM_FORCE + 2;
      const pitchX = (gridWidth - size) / (cols - 1);
      const pitchY = size * QUANTUM_LINE;
      width = gridWidth + 2 * pad;
      height = (rows - 1) * pitchY + size + 2 * pad;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.style.margin = `${-pad}px`;
      const ratio = devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      dots = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          dots.push({ x: pad + size / 2 + col * pitchX, y: pad + size / 2 + row * pitchY, dx: 0, dy: 0 });
        }
      }
      draw();
    }

    function drawLayer(color, moved) {
      ctx.fillStyle = color;
      ctx.beginPath();
      dots.forEach((dot) => {
        const x = moved ? dot.x + dot.dx : dot.x;
        const y = moved ? dot.y + dot.dy : dot.y;
        ctx.moveTo(x + size / 2, y);
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      });
      ctx.fill();
    }

    // Vert fixe dessous, puis noir (blanc en mode sombre) qui bouge dessus
    function draw() {
      ctx.clearRect(0, 0, width, height);
      drawLayer(QUANTUM_UNDER, false);
      drawLayer(getComputedStyle(canvas).color, true);
    }

    // Comme dans le logiciel : la copie fuit la souris, d'autant plus
    // fort que la souris est proche de son centre
    function frame() {
      if (!running || !canvas.isConnected) {
        running = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const mouseX = pointer.x - rect.left;
      const mouseY = pointer.y - rect.top;
      const radius = QUANTUM_RADIUS;
      const force = QUANTUM_FORCE;

      dots.forEach((dot) => {
        const dx = dot.x + dot.dx - mouseX;
        const dy = dot.y + dot.dy - mouseY;
        const distance = Math.hypot(dx, dy);
        let targetX = 0;
        let targetY = 0;
        if (distance < radius) {
          const angle = Math.atan2(dy, dx);
          const push = force * (1 - distance / radius);
          targetX = Math.cos(angle) * push;
          targetY = Math.sin(angle) * push;
        }
        dot.dx += (targetX - dot.dx) * QUANTUM_EASE;
        dot.dy += (targetY - dot.dy) * QUANTUM_EASE;
      });

      draw();
      requestAnimationFrame(frame);
    }

    layout();
    new ResizeObserver(layout).observe(canvas.parentElement);
    // L'animation ne tourne que quand le ruban est à l'écran
    new IntersectionObserver(([entry]) => {
      const wasRunning = running;
      running = entry.isIntersecting;
      if (running && !wasRunning) requestAnimationFrame(frame);
    }).observe(canvas);
    // Passage clair / sombre : les points changent de couleur
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
  });
}

initQuantum(document);

// ------------------------------------------------------------------
// Défilement automatique (.flipbook) : passe à l'image suivante toutes
// les data-interval millisecondes, d'un coup, sans glissement.
// Ne tourne que quand il est à l'écran ; reste sur la première image si
// le visiteur a demandé moins d'animations à son ordinateur.
// ------------------------------------------------------------------
function initFlipbooks(root) {
  root.querySelectorAll('.flipbook').forEach((flipbook) => {
    const images = [...flipbook.children];
    const interval = Number(flipbook.dataset.interval) || 400;
    let index = 0;
    let timer = null;

    images[0].classList.add('is-active');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const next = () => {
      if (!flipbook.isConnected) return clearInterval(timer);
      images[index].classList.remove('is-active');
      index = (index + 1) % images.length;
      images[index].classList.add('is-active');
    };

    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      timer = entry.isIntersecting ? setInterval(next, interval) : null;
    }).observe(flipbook);
  });
}

initFlipbooks(document);

// ------------------------------------------------------------------
// Images en grand (galerie marquée data-zoom) : clic sur une image =
// elle s'ouvre en plein écran. Ensuite clic à droite = image suivante,
// à gauche = précédente (flèches du clavier et glissement du doigt aussi),
// parmi toutes les images de la galerie. Fermer : CLOSE ou Échap.
// Les vidéos et le diaporama gardent leur fonctionnement normal.
// ------------------------------------------------------------------
let zoom = null;
let zoomImages = [];
let zoomIndex = 0;

function showZoom(index) {
  const count = zoomImages.length;
  zoomIndex = (index + count) % count;
  const source = zoomImages[zoomIndex];
  const big = zoom.querySelector('.zoom__image');
  big.src = source.currentSrc || source.src;
  big.alt = source.alt || source.parentElement.getAttribute('aria-label') || '';
  zoom.querySelector('.zoom__count').textContent = `${zoomIndex + 1} / ${count}`;
  // Charge déjà les voisines pour qu'elles s'affichent tout de suite
  [1, -1].forEach((step) => {
    new Image().src = zoomImages[(zoomIndex + step + count) % count].src;
  });
}

function buildZoom() {
  zoom = document.createElement('dialog');
  zoom.className = 'lightbox zoom';
  zoom.setAttribute('aria-label', 'Image en grand');
  zoom.innerHTML = `
    <div class="zoom__bar">
      <span class="zoom__count"></span>
      <button class="lightbox__close" type="button">CLOSE</button>
    </div>
    <div class="zoom__stage"><img class="zoom__image" alt=""></div>`;
  document.body.append(zoom);

  const stage = zoom.querySelector('.zoom__stage');
  const onLeftHalf = (event) =>
    event.clientX - stage.getBoundingClientRect().left < stage.offsetWidth / 2;

  stage.addEventListener('click', (event) => showZoom(zoomIndex + (onLeftHalf(event) ? -1 : 1)));
  // Flèche gauche ou droite selon la moitié survolée, comme sur le diaporama
  stage.addEventListener('mousemove', (event) => {
    stage.classList.toggle('slider--prev', onLeftHalf(event));
  });
  zoom.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') showZoom(zoomIndex + 1);
    if (event.key === 'ArrowLeft') showZoom(zoomIndex - 1);
  });

  let touchX = null;
  stage.addEventListener('touchstart', (event) => {
    touchX = event.touches[0].clientX;
  }, { passive: true });
  stage.addEventListener('touchend', (event) => {
    const dx = event.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) {
      event.preventDefault(); // pas de clic en plus après le glissement
      showZoom(zoomIndex + (dx < 0 ? 1 : -1));
    }
  });

  zoom.querySelector('.lightbox__close').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', (event) => {
    if (event.target === zoom) zoom.close();
  });
  zoom.addEventListener('close', () => {
    document.documentElement.classList.remove('lightbox-open');
  });
}

function initZoom(root) {
  root.querySelectorAll('.gallery[data-zoom]').forEach((gallery) => {
    gallery.addEventListener('click', (event) => {
      const image = event.target.closest('img');
      if (!image || image.closest('.slider')) return;
      if (!zoom) buildZoom();
      zoomImages = [...gallery.querySelectorAll('img')];
      showZoom(zoomImages.indexOf(image));
      zoom.showModal();
      document.documentElement.classList.add('lightbox-open');
    });
  });
}

initZoom(document);

// ------------------------------------------------------------------
// Page projet par-dessus la homepage : un lien data-project charge la
// page, qui monte depuis le bas. Retour (nom, Échap ou bouton
// précédent du navigateur) : elle redescend.
// ------------------------------------------------------------------
const homeTitle = document.title;
let overlay = null;
let pausedVideos = [];

async function openProject(url, addToHistory) {
  if (overlay) return;
  let doc;
  try {
    const response = await fetch(url);
    doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  } catch {
    location.href = url; // si le chargement échoue, on ouvre la page normalement
    return;
  }

  overlay = document.createElement('div');
  updateCursorSize(); // taille de base sur la page projet
  overlay.className = 'overlay';
  overlay.append(document.importNode(doc.querySelector('.project-page'), true));
  document.body.append(overlay);
  initSliders(overlay);
  initQuantum(overlay);
  initFlipbooks(overlay);
  initZoom(overlay);

  // Le nom ramène à la homepage, GO UP remonte en haut du projet
  overlay.querySelectorAll('[data-close]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      history.back();
    });
  });
  overlay.querySelector('.go-up').addEventListener('click', (event) => {
    event.preventDefault();
    overlay.scrollTo({ top: 0, behavior: 'smooth' });
  });
  overlay.querySelectorAll('video').forEach((video) => video.play().catch(() => {}));

  if (addToHistory) history.pushState({ project: url }, '', url);
  document.title = doc.title;

  // Les vidéos de la homepage se mettent en pause pendant ce temps
  pausedVideos = [...document.querySelectorAll('.projects video')].filter((video) => !video.paused);
  pausedVideos.forEach((video) => video.pause());

  overlay.getBoundingClientRect(); // part bien d'en bas, hors de l'écran
  overlay.classList.add('is-open');
  document.documentElement.classList.add('overlay-open');
}

function closeProject() {
  if (!overlay) return;
  const closing = overlay;
  overlay = null;
  updateCursorSize(); // retour à la taille choisie sur la homepage
  closing.classList.remove('is-open');
  document.documentElement.classList.remove('overlay-open');
  document.title = homeTitle;
  pausedVideos.forEach((video) => video.play().catch(() => {}));
  const duration = parseFloat(getComputedStyle(closing).transitionDuration) * 1000;
  setTimeout(() => closing.remove(), duration);
}

document.querySelectorAll('a[data-project]').forEach((link) => {
  link.addEventListener('click', (event) => {
    // Cmd/Ctrl + clic : nouvel onglet, comme un lien normal
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openProject(link.href, true);
  });
});

window.addEventListener('popstate', (event) => {
  if (event.state && event.state.project) openProject(event.state.project, false);
  else closeProject();
});

document.addEventListener('keydown', (event) => {
  // Échap ferme d'abord l'image ou la vidéo en grand, pas la page projet
  if (event.key === 'Escape' && overlay && !document.querySelector('dialog[open]')) history.back();
});
