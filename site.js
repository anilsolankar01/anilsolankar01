const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const servicesNav = document.querySelector('.services-nav');
servicesNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    servicesNav.open = false;
    servicesNav.querySelector('summary').focus({ preventScroll: true });
  }
});
document.addEventListener('click', (event) => {
  if (!servicesNav.contains(event.target)) servicesNav.open = false;
});
servicesNav.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && servicesNav.open) {
    servicesNav.open = false;
    servicesNav.querySelector('summary').focus();
  }
});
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
const portrait = document.querySelector('.portrait-frame');
const emberState = { spread: 0 };
let paintEmbers = () => {};

portraitArt.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || motionPreference.matches) return;
  const bounds = portrait.getBoundingClientRect();
  portrait.style.setProperty('--light-x', `${100 * (event.clientX - bounds.left) / bounds.width}%`);
  portrait.style.setProperty('--light-y', `${100 * (event.clientY - bounds.top) / bounds.height}%`);
  portrait.style.setProperty('--light-strength', '1');
});
portraitArt.addEventListener('pointerleave', () => {
  for (const property of ['--light-x', '--light-y', '--light-strength']) {
    portrait.style.removeProperty(property);
  }
});

if (!motionPreference.matches) {
  startScrollAnimations().catch(console.warn);
  startEmbers().catch(console.warn);
}

async function startScrollAnimations() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/index.js'),
    import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/ScrollTrigger.js'),
  ]);
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.service-line', { '--service-progress': 0 }, {
      '--service-progress': 1, ease: 'none',
      scrollTrigger: { trigger: '.service-list', start: 'top 72%', end: 'bottom 65%', scrub: .45 },
    });
    for (const entry of document.querySelectorAll('.service-entry')) {
      ScrollTrigger.create({ trigger: entry, start: 'top 72%', end: 'bottom 48%', toggleClass: 'is-active' });
    }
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
    const graph = document.querySelector('.experience-graph');
    const drawGraph = gsap.timeline({ scrollTrigger: { trigger: graph, start: 'top 94%', end: 'center 56%', scrub: .35 } });
    drawGraph.fromTo('.graph-trace', { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none' });
    drawGraph.from('.graph-stems, .graph-node', { opacity: 0, stagger: .06, duration: .13 }, .12);
    const scroll = gsap.timeline({
      scrollTrigger: {
        trigger: '.hero-art',
        start: 'center 57%',
        end: 'bottom 18%',
        scrub: .45,
      },
      onUpdate: () => paintEmbers(),
    });
    scroll.to(portrait, { '--zoom': 1, duration: .48, ease: 'none' }, 0);
    scroll.to(portrait, { '--edge-fade': '28%', duration: .58, ease: 'none' }, .42);
    scroll.fromTo(emberState, { spread: 0 }, { spread: 1, duration: .62, ease: 'none' }, .38);
    return () => {
      emberState.spread = 0;
      paintEmbers();
    };
  });
}

async function startEmbers() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js');
  const mount = document.querySelector('.portrait-embers');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const count = 380;
  const positions = new Float32Array(count * 3);
  const drifts = new Float32Array(count * 2);
  const seeds = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    const direction = index % 2 ? 1 : -1;
    const y = Math.random() * 1.88 - .94;
    const edge = Math.random();
    positions[index * 3] = direction * ((direction < 0 ? .42 : .67) + edge * .13);
    positions[index * 3 + 1] = y;
    drifts[index * 2] = direction * (.10 + Math.random() * .26);
    drifts[index * 2 + 1] = -(.16 + Math.random() * .72);
    seeds[index] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('drift', new THREE.BufferAttribute(drifts, 2));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { spread: { value: 0 }, density: { value: 1 } },
    vertexShader: `
      uniform float spread;
      uniform float density;
      attribute vec2 drift;
      attribute float seed;
      varying float opacity;
      varying float tint;
      void main() {
        float life = clamp((spread - seed * .34) / .66, 0.0, 1.0);
        vec3 point = position;
        point.xy += drift * life;
        point.x += sin(life * 9.0 + seed * 17.0) * life * .065;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
        gl_PointSize = (2.2 + seed * 7.0) * density * (1.0 - life * .48);
        opacity = smoothstep(0.0, .15, life) * (1.0 - smoothstep(.48, 1.0, life));
        tint = seed;
      }`,
    fragmentShader: `
      varying float opacity;
      varying float tint;
      void main() {
        float radius = length(gl_PointCoord - vec2(.5));
        float glow = 1.0 - smoothstep(.09, .5, radius);
        vec3 color = mix(vec3(1.0, .26, .035), vec3(1.0, .87, .48), tint);
        gl_FragColor = vec4(color, glow * glow * opacity);
      }`,
  });
  const embers = new THREE.Points(geometry, material);
  embers.frustumCulled = false;
  scene.add(embers);
  mount.append(renderer.domElement);

  paintEmbers = () => {
    if (motionPreference.matches || document.hidden) return;
    material.uniforms.spread.value = emberState.spread;
    renderer.render(scene, camera);
  };

  const resize = () => {
    const density = Math.min(devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(density);
    material.uniforms.density.value = density;
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    paintEmbers();
  };
  new ResizeObserver(resize).observe(mount);
  document.addEventListener('visibilitychange', paintEmbers);
  resize();
}
