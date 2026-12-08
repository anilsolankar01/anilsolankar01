(() => {
  const preference = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const canvas = document.querySelector('.cursor-fx');
  const context = canvas.getContext('2d');
  if (!context) return;

  const palette = ['#baff66', '#d4ffd4', '#a789ff', '#eafff1'];
  // Trail colors, from the oldest point to the cursor tip.
  const trailColors = [[139, 94, 231], [148, 255, 152], [233, 255, 244]];
  const trail = [];
  const sparks = [];
  let previous = null;
  let frame = 0;
  let lastSample = 0;
  let lastBurst = -Infinity;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function clear() {
    context.clearRect(0, 0, innerWidth, innerHeight);
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = null;
    lastSample = 0;
    trail.length = 0;
    sparks.length = 0;
    clear();
  }

  function trailColor(freshness) {
    const position = freshness * (trailColors.length - 1);
    const index = Math.min(Math.floor(position), trailColors.length - 2);
    const mix = position - index;
    const channels = trailColors[index].map((start, channel) =>
      Math.round(start + (trailColors[index + 1][channel] - start) * mix)
    );
    return `rgb(${channels.join(', ')})`;
  }

  function draw(time) {
    frame = 0;
    clear();
    while (trail.length && time - trail[0].time > 420) trail.shift();
    context.lineCap = 'round';
    for (let index = 1; index < trail.length; index++) {
      const from = trail[index - 1];
      const to = trail[index];
      if (to.first) continue;
      if (from.x === to.x && from.y === to.y) continue;
      const fade = Math.max(0, Math.min(1, 1 - (time - from.time) / 420));
      const tipFade = Math.max(0, Math.min(1, 1 - (time - to.time) / 420));
      const gradient = context.createLinearGradient(from.x, from.y, to.x, to.y);
      gradient.addColorStop(0, trailColor(fade));
      gradient.addColorStop(1, trailColor(tipFade));
      context.globalAlpha = fade * 0.42;
      context.strokeStyle = gradient;
      context.lineWidth = 2 + fade * 7;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
      context.globalAlpha = fade * 0.88;
      context.lineWidth = 0.5 + fade * 1.4;
      context.stroke();
    }

    for (let index = sparks.length - 1; index >= 0; index--) {
      const spark = sparks[index];
      const age = time - spark.time;
      const fade = Math.max(0, 1 - age / spark.life);
      if (!fade) {
        sparks.splice(index, 1);
        continue;
      }
      const travel = age * (1 - age / (2 * spark.life));
      context.save();
      context.translate(spark.x + spark.vx * travel, spark.y + spark.vy * travel + age * age * 0.00012);
      context.rotate(spark.angle + age * 0.005);
      context.globalAlpha = fade;
      context.fillStyle = spark.color;
      const radius = spark.size * (0.45 + fade * 0.55);
      context.beginPath();
      context.moveTo(0, -radius * 1.9);
      context.lineTo(radius * 0.55, -radius * 0.4);
      context.lineTo(radius, 0);
      context.lineTo(radius * 0.55, radius * 0.4);
      context.lineTo(0, radius * 1.9);
      context.lineTo(-radius * 0.55, radius * 0.4);
      context.lineTo(-radius, 0);
      context.lineTo(-radius * 0.55, -radius * 0.4);
      context.closePath();
      context.fill();
      context.restore();
    }
    context.globalAlpha = 1;
    if (trail.length || sparks.length) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function emit(x, y, time, count, speed) {
    if (sparks.length + count > 125) sparks.splice(0, sparks.length + count - 125);
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.25 + Math.random() * 0.75);
      sparks.push({
        x, y, time, angle,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 310 + Math.random() * 400,
        size: 1.2 + Math.random() * 3.5,
        color: palette[index % palette.length],
      });
    }
  }

  addEventListener('pointermove', (event) => {
    if (!preference.matches || event.pointerType !== 'mouse') return;
    const time = performance.now();
    if (time - lastSample < 12) return;
    lastSample = time;
    const { clientX: x, clientY: y } = event;
    const first = !previous || time - previous.time > 170;
    const distance = first ? 0 : Math.hypot(x - previous.x, y - previous.y);
    trail.push({ x, y, time, first });
    if (trail.length > 40) trail.shift();
    previous = { x, y, time };
    if (distance > 3) emit(x, y, time, distance > 22 ? 5 : 2, 0.12);
    schedule();
  }, { passive: true });

  addEventListener('pointerdown', (event) => {
    if (!preference.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
    const time = performance.now();
    if (time - lastBurst < 120) return;
    lastBurst = time;
    emit(event.clientX, event.clientY, time, 26, 0.42);
    schedule();
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => { previous = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  preference.addEventListener('change', reset);
  addEventListener('resize', resize);
  resize();
})();
