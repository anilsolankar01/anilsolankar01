const workflow = document.querySelector('.workflow');
const panel = workflow.querySelector('.workflow-panel');
const runButton = workflow.querySelector('.workflow-run');
const steps = [...workflow.querySelectorAll('.workflow-steps button')];
const status = workflow.querySelector('.workflow-status');
const visual = workflow.querySelector('.workflow-visual');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const messages = [
  'A refund request arrives. The workflow captures the order and reason for the request.',
  'The workflow checks the order against the refund policy and flags anything that needs a person to review.',
  'The workflow routes the request and its history to the support team for a decision.',
];
let stage = 0;
let timer;

function showStage(next) {
  stage = next;
  visual.dataset.stage = next;
  steps.forEach((button, index) => button.setAttribute('aria-pressed', String(index === next)));
  status.textContent = messages[next];
}

function stopRun() {
  clearTimeout(timer);
  runButton.disabled = false;
  runButton.textContent = 'Run demo';
}

runButton.addEventListener('click', () => {
  showStage(0);
  runButton.disabled = true;
  runButton.textContent = 'Running…';
  function advance() {
    showStage(stage + 1);
    if (stage === 2) stopRun();
    else timer = setTimeout(advance, 1700);
  }
  timer = setTimeout(advance, 1700);
});

steps.forEach((button, index) => {
  button.disabled = false;
  button.addEventListener('click', () => {
    stopRun();
    showStage(index);
  });
});
runButton.disabled = false;
showStage(0);

panel.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || motion.matches) return;
  const { left, top, width, height } = panel.getBoundingClientRect();
  panel.style.setProperty('--panel-rx', `${4 - 8 * (event.clientY - top) / height}deg`);
  panel.style.setProperty('--panel-ry', `${8 * (event.clientX - left) / width - 4}deg`);
});
panel.addEventListener('pointerleave', () => {
  panel.style.removeProperty('--panel-rx');
  panel.style.removeProperty('--panel-ry');
});

if (!motion.matches) createParticles().catch(console.warn);

async function createParticles() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js');
  const mount = workflow.querySelector('.workflow-particles');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true });
  } catch {
    return;
  }
  const count = 2300;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const orb = new Float32Array(count * 3);
  const galaxy = new Float32Array(count * 3);
  const brain = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const mint = new THREE.Color('#a8ffd2');
  const violet = new THREE.Color('#aa79ff');
  const color = new THREE.Color();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const offset = i * 3;
    const height = 1 - 2 * (i + .5) / count;
    const angle = goldenAngle * i;
    const radius = Math.sqrt(1 - height * height);
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    const shell = .68 + Math.random() * .34;
    orb.set([x * shell, height * shell, z * shell], offset);

    const orbit = Math.sqrt(Math.random()) * 1.45;
    const arm = i % 4 * Math.PI / 2 + orbit * 3 + (Math.random() - .5) * .65;
    galaxy.set([Math.cos(arm) * orbit, (Math.random() - .5) * .16, Math.sin(arm) * orbit], offset);

    const side = i % 2 ? 1 : -1;
    const folds = 1 + .105 * Math.sin(angle * 5 + height * 17) * Math.cos(height * 21);
    brain.set([side * (.43 + x * .4 * folds), height * .58 * folds + .08, z * .9 * folds], offset);
    if (i % 20 === 0) {
      brain.set([x * .13, -.47 + height * .14, -.25 + z * .23], offset);
    }
    color.copy(mint).lerp(violet, Math.random()).toArray(colors, offset);
  }
  positions.set(orb);
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: .025, vertexColors: true, transparent: true, opacity: .85,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(cloud);
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 20);
  camera.position.z = 4.6;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  mount.append(renderer.domElement);
  visual.classList.add('has-particles');

  const shapes = [orb, galaxy, brain];
  let pointerX = 0;
  let pointerY = 0;
  let visible = false;
  let previousTime = 0;

  function frame(time) {
    const dt = previousTime ? Math.min(.05, (time - previousTime) / 1000) : 1 / 60;
    previousTime = time;
    const easing = 1 - Math.exp(-dt * 4.2);
    const shape = shapes[stage];
    for (let i = 0; i < positions.length; i++) positions[i] += (shape[i] - positions[i]) * easing;
    position.needsUpdate = true;
    const pitch = stage === 1 ? .78 : -.12;
    cloud.rotation.x += (pitch + pointerY * .25 - cloud.rotation.x) * easing;
    cloud.rotation.y += ((stage === 2 ? .6 : 0) + pointerX * .55 + Math.sin(time / 1900) * .27 - cloud.rotation.y) * easing;
    cloud.rotation.z = Math.sin(time / 2800) * .1;
    cloud.scale.setScalar(1 + Math.sin(time / 670) * .025);
    renderer.render(scene, camera);
  }

  function syncAnimation() {
    previousTime = 0;
    visual.classList.toggle('has-particles', !motion.matches);
    mount.hidden = motion.matches;
    renderer.setAnimationLoop(visible && !document.hidden && !motion.matches ? frame : null);
  }

  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = visual;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }).observe(visual);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(visual);

  visual.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || motion.matches) return;
    const rect = visual.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) / rect.width - .5;
    pointerY = (event.clientY - rect.top) / rect.height - .5;
  });
  visual.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
  document.addEventListener('visibilitychange', syncAnimation);
  motion.addEventListener('change', syncAnimation);
}
