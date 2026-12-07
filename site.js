const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const contactForm = document.querySelector('.contact-form');
const interest = document.querySelector('#interest');
for (const link of document.querySelectorAll('[data-interest]')) {
  link.addEventListener('click', () => { interest.value = link.dataset.interest; });
}
contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const details = new FormData(contactForm);
  const subject = encodeURIComponent(`Project inquiry — ${details.get('interest')}`);
  const body = encodeURIComponent(`Hi Anil,\n\n${details.get('brief').trim()}\n\nThanks!`);
  location.href = `mailto:anilsolankar01@gmail.com?subject=${subject}&body=${body}`;
});

const progress = document.querySelector('.progress');
function updateProgress() {
  const scrollableHeight = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${scrollableHeight > 0 ? scrollY / scrollableHeight : 0})`;
}
addEventListener('scroll', updateProgress, { passive: true });
addEventListener('resize', updateProgress);
updateProgress();

const portraitArt = document.querySelector('.hero-art');
const portraitDeck = document.querySelector('.portrait-deck');
const portraitPrints = [...portraitDeck.querySelectorAll('.print')];
const portraitControls = document.querySelector('.portrait-controls');
const portraitCount = document.querySelector('.portrait-count');
let activePortrait = 0;

for (const button of portraitControls.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => {
    const total = portraitPrints.length;
    activePortrait = (activePortrait + Number(button.dataset.step) + total) % total;
    const depths = ['front', 'left', 'right'];
    portraitPrints.forEach((print, index) => {
      const position = (index - activePortrait + total) % total;
      print.dataset.depth = depths[position];
      if (position === 0) print.removeAttribute('aria-hidden');
      else print.setAttribute('aria-hidden', 'true');
    });
    portraitCount.textContent = `${activePortrait + 1} / ${total}`;
  });
}
portraitControls.hidden = false;

portraitArt.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || motionPreference.matches) return;
  const bounds = portraitArt.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  portraitDeck.style.setProperty('--deck-x', `${-18 * y}deg`);
  portraitDeck.style.setProperty('--deck-y', `${22 * x}deg`);
});
portraitArt.addEventListener('pointerleave', () => {
  portraitDeck.style.removeProperty('--deck-x');
  portraitDeck.style.removeProperty('--deck-y');
});

if (!motionPreference.matches) {
  startScrollAnimations().catch(console.warn);
  startOrbit().catch(console.warn);
}

async function startScrollAnimations() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/index.js'),
    import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/ScrollTrigger.js'),
  ]);
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    if (scrollY < 100) {
      gsap.from('.intro', { y: 22, opacity: 0, duration: 0.75, stagger: 0.075, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
    for (const element of document.querySelectorAll('.reveal')) {
      if (element.getBoundingClientRect().top < innerHeight * 0.9) continue;
      ScrollTrigger.create({
        trigger: element,
        start: 'top 91%',
        once: true,
        onEnter: () => gsap.from(element, {
          y: 32, opacity: 0.25, duration: 0.75, ease: 'power3.out', clearProps: 'transform,opacity',
        }),
      });
    }
    gsap.to('.portrait-parallax', {
      yPercent: 7, rotation: -5,
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.7 },
    });
  });
}

async function startOrbit() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js');
  const art = document.querySelector('.hero-art');
  const mount = document.querySelector('.orbit');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 50);
  camera.position.z = 8;
  const rings = new THREE.Group();
  scene.add(rings);

  function makeRing(radius, tube, color, opacity) {
    const geometry = new THREE.TorusGeometry(radius, tube, 8, 140);
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    rings.add(mesh);
    return mesh;
  }

  const primary = makeRing(1.95, 0.012, 0xffb638, 0.9);
  primary.rotation.set(1.12, -0.2, 0.4);
  const secondary = makeRing(2.08, 0.005, 0xffd58b, 0.55);
  secondary.rotation.set(1.05, 0.24, -0.4);
  const glow = makeRing(1.95, 0.035, 0xff822b, 0.16);
  glow.rotation.copy(primary.rotation);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffedc7 }));
  rings.add(spark);

  mount.append(renderer.domElement);
  let visible = false;
  let targetX = 0;
  let targetY = 0;

  function render(time) {
    const seconds = time / 1000;
    const scroll = Math.min(1, Math.max(0, -art.getBoundingClientRect().top / art.offsetHeight));
    rings.rotation.x += (targetY * 0.24 - rings.rotation.x) * 0.06;
    rings.rotation.y += (targetX * 0.3 + scroll - rings.rotation.y) * 0.06;
    rings.rotation.z = 0.15 + Math.sin(seconds * 0.45) * 0.15;
    spark.position.set(Math.cos(seconds * 0.7) * 1.95, Math.sin(seconds * 0.7) * 1.95, 0);
    spark.position.applyEuler(primary.rotation);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = mount;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.z = Math.max(8, 7.1 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render(performance.now());
  }

  function syncMotion() {
    art.classList.toggle('has-webgl', !motionPreference.matches);
    mount.hidden = motionPreference.matches;
    renderer.setAnimationLoop(visible && !document.hidden && !motionPreference.matches ? render : null);
  }

  art.addEventListener('pointermove', (event) => {
    const bounds = art.getBoundingClientRect();
    targetX = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    targetY = 2 * (event.clientY - bounds.top) / bounds.height - 1;
  });
  art.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });
  new ResizeObserver(resize).observe(art);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(art);
  motionPreference.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  resize();
  syncMotion();
}
