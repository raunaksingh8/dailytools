import { useEffect, useRef, useState } from 'react'; // HOLIDAY
import './festive.css';

const NAVBAR_HEIGHT = 56;
const SAMPLE_STEP = 4;

/**
 * Generate a smooth, clearly uneven snow height profile with rounded lobes
 * and dips (never pointed cones or a flat line), peaking near the search box bottom.
 */
function createSnowProfile(count, width, scale) {
  const profile = new Float32Array(count);
  const maxPeak = 17.5 * scale;
  const minFloor = 3.5 * scale;

  // Add 6 to 9 random rounded cosine lobes of varied widths and heights
  const lobeCount = 6 + Math.floor(Math.random() * 4);
  for (let l = 0; l < lobeCount; l++) {
    const center = Math.random() * width;
    const halfWidth = (45 + Math.random() * 110) * scale;
    const amp = 0.35 + Math.random() * 0.85;

    for (let i = 0; i < count; i++) {
      const x = (i / Math.max(1, count - 1)) * width;
      const dist = Math.abs(x - center);
      if (dist < halfWidth) {
        // Raised cosine (Hann) lobe: smooth, rounded top, zero derivative at peak
        const w = 0.5 * (1 + Math.cos((Math.PI * dist) / halfWidth));
        profile[i] += amp * w;
      }
    }
  }

  // Carve 2 to 3 gentle dips so the silhouette has clear valleys
  const dipCount = 2 + Math.floor(Math.random() * 2);
  for (let d = 0; d < dipCount; d++) {
    const center = (0.1 + Math.random() * 0.8) * width;
    const halfWidth = (35 + Math.random() * 65) * scale;
    const depth = 0.35 + Math.random() * 0.35;

    for (let i = 0; i < count; i++) {
      const x = (i / Math.max(1, count - 1)) * width;
      const dist = Math.abs(x - center);
      if (dist < halfWidth) {
        const w = 0.5 * (1 + Math.cos((Math.PI * dist) / halfWidth));
        profile[i] *= 1 - depth * w;
      }
    }
  }

  // Normalize into [minFloor, maxPeak]
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < count; i++) {
    if (profile[i] < minVal) minVal = profile[i];
    if (profile[i] > maxVal) maxVal = profile[i];
  }

  const span = maxVal - minVal || 1;
  for (let i = 0; i < count; i++) {
    const norm = (profile[i] - minVal) / span;
    profile[i] = minFloor + norm * (maxPeak - minFloor);
  }

  return profile;
}

function createFlake(width, scale, startAtTop = false) {
  return {
    x: Math.random() * width,
    y: startAtTop ? -4 - Math.random() * 12 : Math.random() * NAVBAR_HEIGHT,
    r: (1.1 + Math.random() * 1.5) * scale,
    vy: (18 + Math.random() * 24) * scale,
    swayAmp: (4 + Math.random() * 8) * scale,
    swayFreq: 1.2 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + Math.random() * 0.45,
  };
}

function drawSnowLayer(ctx, snow, width, height) {
  const count = snow.length;
  if (count < 2) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height);

  const stepX = width / (count - 1);
  ctx.lineTo(0, height - snow[0]);

  for (let i = 0; i < count - 1; i++) {
    const x0 = i * stepX;
    const y0 = height - snow[i];
    const x1 = (i + 1) * stepX;
    const y1 = height - snow[i + 1];
    const midX = (x0 + x1) * 0.5;
    const midY = (y0 + y1) * 0.5;
    ctx.quadraticCurveTo(x0, y0, midX, midY);
  }

  ctx.lineTo(width, height - snow[count - 1]);
  ctx.lineTo(width, height);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, height - 20, 0, height);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(1, 'rgba(219, 234, 254, 0.92)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function drawRoller(ctx, x, dir, scale, drumAngle, wheelAngle) {
  ctx.save();
  ctx.translate(x, NAVBAR_HEIGHT);
  ctx.scale(dir * scale, scale);

  // Rear wheel (dark rubber + rotating spokes)
  const wheelX = -15;
  const wheelY = -7;
  const wheelR = 7;
  ctx.save();
  ctx.translate(wheelX, wheelY);
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  ctx.rotate(wheelAngle);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (wheelR - 2), Math.sin(a) * (wheelR - 2));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.restore();

  // Chassis & yoke connecting cab to front drum
  ctx.fillStyle = '#475569';
  ctx.fillRect(-16, -11, 40, 4);
  ctx.beginPath();
  ctx.moveTo(6, -11);
  ctx.lineTo(24, -10);
  ctx.lineTo(24, -7);
  ctx.lineTo(6, -7);
  ctx.closePath();
  ctx.fillStyle = '#334155';
  ctx.fill();

  // Red cab body with green festive stripe
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-22, -21, 30, 11, 2.5);
  ctx.fill();

  // Green stripe along cab
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(-21.5, -15.5, 29, 3);

  // Cab backrest / seat support
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(-21, -26, 4, 6);

  // Santa seated in cab
  // Torso
  ctx.fillStyle = '#d32f2f';
  ctx.beginPath();
  ctx.roundRect(-16, -28, 10, 9, 3);
  ctx.fill();

  // Head
  ctx.fillStyle = '#f5c6a5';
  ctx.beginPath();
  ctx.arc(-11, -31.5, 4, 0, Math.PI * 2);
  ctx.fill();

  // Beard
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-9.5, -29.5, 3.2, 0, Math.PI);
  ctx.fill();

  // Santa Hat
  ctx.fillStyle = '#d32f2f';
  ctx.beginPath();
  ctx.moveTo(-15.5, -33.5);
  ctx.quadraticCurveTo(-11, -41, -5, -34.5);
  ctx.lineTo(-7.5, -33);
  ctx.closePath();
  ctx.fill();

  // Hat trim & pom-pom
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-15.5, -34.8, 9, 2.4, 1.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-4.5, -34.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Steering column & wheel
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -21);
  ctx.lineTo(-2, -27);
  ctx.stroke();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4.5, -28.5);
  ctx.lineTo(0.5, -25.5);
  ctx.stroke();

  // Santa's arm + glove holding the steering wheel
  ctx.strokeStyle = '#e53935';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -25);
  ctx.lineTo(-3, -26.5);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-2.5, -26.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Wide grey steel drum in front (rotating)
  const drumX = 24;
  const drumY = -10;
  const drumR = 10;
  ctx.save();
  ctx.translate(drumX, drumY);

  const drumGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, drumR);
  drumGrad.addColorStop(0, '#e2e8f0');
  drumGrad.addColorStop(0.65, '#94a3b8');
  drumGrad.addColorStop(1, '#64748b');

  ctx.beginPath();
  ctx.arc(0, 0, drumR, 0, Math.PI * 2);
  ctx.fillStyle = drumGrad;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#475569';
  ctx.stroke();

  // Rotating bolts / ribs on the steel drum
  ctx.rotate(drumAngle);
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (drumR - 2), Math.sin(a) * (drumR - 2));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function NavSnow() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = container.clientWidth || window.innerWidth;
    let scale = width < 768 ? 0.72 : 1;
    let sampleCount = Math.max(24, Math.floor(width / SAMPLE_STEP) + 1);

    let snow = new Float32Array(sampleCount);
    let targetProfile = createSnowProfile(sampleCount, width, scale);
    let cycleDuration = 38 + Math.random() * 18; // 38–56 seconds full build
    let triggerRatio = 0.85 + Math.random() * 0.05; // trigger at 85–90%
    let buildElapsed = 0;

    // Snowflakes
    const getFlakeCount = (w) => Math.max(18, Math.min(55, Math.round(w / 24)));
    let flakes = Array.from({ length: getFlakeCount(width) }, () => createFlake(width, scale, false));

    // Roller state (~half navbar height: 0.76 * 38px ≈ 28.8px on desktop)
    const getRollerScale = () => scale * 0.76;
    let rollerActive = false;
    let rollerDir = 1; // 1 = left->right, -1 = right->left
    let rollerX = -45 * getRollerScale();
    let drumAngle = 0;
    let wheelAngle = 0;
    const rollerSpeed = () => 95 * scale;

    const syncSize = () => {
      const nextWidth = container.clientWidth || window.innerWidth;
      if (!nextWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(nextWidth * dpr);
      canvas.height = Math.round(NAVBAR_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (Math.abs(nextWidth - width) > 2) {
        const oldSnow = snow;
        const oldCount = oldSnow.length;
        width = nextWidth;
        scale = width < 768 ? 0.72 : 1;
        sampleCount = Math.max(24, Math.floor(width / SAMPLE_STEP) + 1);
        const nextSnow = new Float32Array(sampleCount);
        for (let i = 0; i < sampleCount; i++) {
          const srcIdx = Math.min(oldCount - 1, Math.round((i / (sampleCount - 1)) * (oldCount - 1)));
          nextSnow[i] = oldSnow[srcIdx] || 0;
        }
        snow = nextSnow;
        targetProfile = createSnowProfile(sampleCount, width, scale);

        const desiredFlakes = getFlakeCount(width);
        if (flakes.length < desiredFlakes) {
          while (flakes.length < desiredFlakes) flakes.push(createFlake(width, scale, false));
        } else if (flakes.length > desiredFlakes) {
          flakes.length = desiredFlakes;
        }
      }
    };

    syncSize();
    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(container);

    let rafId = null;
    let lastTime = performance.now();
    let totalTime = 0;

    const tick = (now) => {
      if (reducedMotion || document.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      totalTime += dt;

      ctx.clearRect(0, 0, width, NAVBAR_HEIGHT);

      // 1. Update & draw continuous falling snow
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        const drawX = f.x + Math.sin(totalTime * f.swayFreq + f.phase) * f.swayAmp;

        const col = Math.max(0, Math.min(sampleCount - 1, Math.round((drawX / width) * (sampleCount - 1))));
        const surfaceY = NAVBAR_HEIGHT - snow[col];

        if (f.y >= surfaceY) {
          flakes[i] = createFlake(width, scale, true);
        } else {
          ctx.globalAlpha = f.alpha;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 2. Accumulate snow toward random uneven target profile
      buildElapsed += dt;
      for (let i = 0; i < sampleCount; i++) {
        if (snow[i] < targetProfile[i]) {
          const rate = targetProfile[i] / cycleDuration;
          snow[i] = Math.min(targetProfile[i], snow[i] + rate * dt);
        }
      }

      // Trigger Santa's roller once snow reaches 85–90% of its target profile
      if (!rollerActive && buildElapsed >= cycleDuration * triggerRatio) {
        rollerActive = true;
        // Generate a fresh random profile for the snow collecting behind him
        targetProfile = createSnowProfile(sampleCount, width, scale);
        cycleDuration = 38 + Math.random() * 18;
        triggerRatio = 0.85 + Math.random() * 0.05;
        buildElapsed = 0;
        const margin = 46 * getRollerScale();
        rollerX = rollerDir === 1 ? -margin : width + margin;
      }

      // 3. Move Santa's roller & clear ONLY snow under the front drum
      const rScale = getRollerScale();
      if (rollerActive) {
        const speed = rollerSpeed();
        rollerX += rollerDir * speed * dt;
        drumAngle += (rollerDir * speed * dt) / (10 * rScale);
        wheelAngle += (rollerDir * speed * dt) / (7 * rScale);

        const drumCenter = rollerX + rollerDir * 24 * rScale;
        const drumHalf = 10 * rScale;
        const leftEdge = drumCenter - drumHalf;
        const rightEdge = drumCenter + drumHalf;

        const iStart = Math.max(0, Math.floor((leftEdge / width) * (sampleCount - 1)));
        const iEnd = Math.min(sampleCount - 1, Math.ceil((rightEdge / width) * (sampleCount - 1)));
        for (let i = iStart; i <= iEnd; i++) {
          snow[i] = 0;
        }

        const margin = 46 * rScale;
        if ((rollerDir === 1 && rollerX >= width + margin) || (rollerDir === -1 && rollerX <= -margin)) {
          rollerActive = false;
          rollerDir *= -1;
        }
      }

      // 4. Draw settled snow, then roller
      drawSnowLayer(ctx, snow, width, NAVBAR_HEIGHT);
      if (rollerActive) {
        drawRoller(ctx, rollerX, rollerDir, rScale, drumAngle, wheelAngle);
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion || document.hidden || rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (e) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopLoop();
        ctx.clearRect(0, 0, width, NAVBAR_HEIGHT);
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    if (!reducedMotion && !document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <div ref={containerRef} className="nav-snow" aria-hidden="true">
      <canvas ref={canvasRef} className="nav-snow-canvas" />
    </div>
  );
}

export function SittingSanta() {
  const anchorRef = useRef(null); // HOLIDAY
  const svgRef = useRef(null); // HOLIDAY
  const [offset, setOffset] = useState(null); // HOLIDAY

  useEffect(() => { // HOLIDAY
    let cancelled = false; // HOLIDAY

    const measure = () => { // HOLIDAY
      const anchor = anchorRef.current; // HOLIDAY
      const svg = svgRef.current; // HOLIDAY
      if (!anchor || !svg) return; // HOLIDAY

      const heading = anchor.closest('h1, h2, h3') || anchor.parentElement; // HOLIDAY
      const prevNode = anchor.previousSibling; // HOLIDAY
      if (!heading || !prevNode || prevNode.nodeType !== Node.TEXT_NODE) return; // HOLIDAY

      const text = prevNode.textContent || ''; // HOLIDAY
      const rIndex = text.lastIndexOf('r'); // HOLIDAY
      if (rIndex === -1) return; // HOLIDAY

      const range = document.createRange(); // HOLIDAY
      range.setStart(prevNode, rIndex); // HOLIDAY
      range.setEnd(prevNode, rIndex + 1); // HOLIDAY

      const rRect = range.getBoundingClientRect(); // HOLIDAY
      const anchorRect = anchor.getBoundingClientRect(); // HOLIDAY
      const svgRect = svg.getBoundingClientRect(); // HOLIDAY
      if (!rRect.width || !svgRect.width || !svgRect.height) return; // HOLIDAY

      // Measure actual glyph ascent of lowercase 'r' in the loaded web font // HOLIDAY
      const style = getComputedStyle(heading); // HOLIDAY
      const measureCanvas = document.createElement('canvas'); // HOLIDAY
      const mCtx = measureCanvas.getContext('2d'); // HOLIDAY
      let rVisualTop = rRect.top + rRect.height * 0.28; // HOLIDAY
      if (mCtx) { // HOLIDAY
        mCtx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`; // HOLIDAY
        const metrics = mCtx.measureText('r'); // HOLIDAY
        if (
          typeof metrics.actualBoundingBoxAscent === 'number' && // HOLIDAY
          typeof metrics.fontBoundingBoxAscent === 'number' && // HOLIDAY
          typeof metrics.fontBoundingBoxDescent === 'number' // HOLIDAY
        ) { // HOLIDAY
          const halfLeading = // HOLIDAY
            (rRect.height - (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent)) / 2; // HOLIDAY
          const baselineY = rRect.top + halfLeading + metrics.fontBoundingBoxAscent; // HOLIDAY
          rVisualTop = baselineY - metrics.actualBoundingBoxAscent; // HOLIDAY
        } // HOLIDAY
      } // HOLIDAY

      // Align Santa's seat (y=106.5 in viewBox 55 20 91 136) raised 0.14em so 'r' curve stays visible // HOLIDAY
      const fontSize = parseFloat(style.fontSize) || 16; // HOLIDAY
      const seatYRatio = (106.5 - 20) / 136; // HOLIDAY
      const seatXRatioMirrored = (146 - 114) / 91; // HOLIDAY
      const rCenterX = (rRect.left + rRect.right) / 2 - anchorRect.left; // HOLIDAY
      const top = (rVisualTop - anchorRect.top - seatYRatio * svgRect.height + 2.5) / fontSize - 0.05; // HOLIDAY
      const left = (rCenterX - seatXRatioMirrored * svgRect.width) / fontSize; // HOLIDAY

      if (!cancelled) { // HOLIDAY
        setOffset({ top, left }); // HOLIDAY
      } // HOLIDAY
    }; // HOLIDAY

    measure(); // HOLIDAY
    if (document.fonts && document.fonts.ready) { // HOLIDAY
      document.fonts.ready.then(measure); // HOLIDAY
    } // HOLIDAY
    window.addEventListener('resize', measure); // HOLIDAY

    return () => { // HOLIDAY
      cancelled = true; // HOLIDAY
      window.removeEventListener('resize', measure); // HOLIDAY
    }; // HOLIDAY
  }, []); // HOLIDAY

  const posStyle = offset ? { top: `${offset.top}em`, left: `${offset.left}em`, bottom: 'auto' } : undefined; // HOLIDAY

  return (
    <span ref={anchorRef} className="santa-anchor" aria-hidden="true"> {/* HOLIDAY */}
      <svg ref={svgRef} className="santa" viewBox="55 20 91 136" style={posStyle}> {/* HOLIDAY */}
        <path d="M135 46l5-18 15 4-5 18z" fill="#2e7d32" /> {/* HOLIDAY */}
        <path d="M149 48l11-12 11 10-11 12z" fill="#dc2626" /> {/* HOLIDAY */}
        <path d="M135 61C150 59 176 76 174 96C172 114 146 114 132 108C118 100 120 76 135 61Z" fill="#a86f35" /> {/* HOLIDAY */}
        <path d="M135 62L124 45Q132 50 137 43Q143 51 150 43Q153 50 162 49L144 64Z" fill="#a86f35" /> {/* HOLIDAY */}
        <path d="M141 68Q158 78 160 94M136 72Q140 82 137 90" fill="none" stroke="#7a4a1e" strokeWidth="2.5" strokeLinecap="round" /> {/* HOLIDAY */}
        <path d="M131 60Q139 67 148 62M146 63q10 3 10 13M146 63q3 8 0 14" fill="none" stroke="#f2c14e" strokeWidth="3.5" strokeLinecap="round" /> {/* HOLIDAY */}
        <path d="M97 70Q99 55 114 55Q132 57 134 82Q136 104 118 106L100 105Z" fill="#d32f2f" />
        <path d="M99 93H134" stroke="#222" strokeWidth="6" />
        <path d="M118 101L82 103" stroke="#b71c1c" strokeWidth="12" strokeLinecap="round" />
        <g className="santa-leg">
          <path d="M82 103Q75 104 75 112V140" fill="none" stroke="#b71c1c" strokeWidth="12" strokeLinecap="round" />
          <path d="M75 135v8" stroke="#fff" strokeWidth="14" />
          <path d="M77 148L63 149" stroke="#222" strokeWidth="11" strokeLinecap="round" />
        </g>
        <path d="M137 62Q120 58 113 70Q108 82 114 94" fill="none" stroke="#7a4a1e" strokeWidth="4" strokeLinecap="round" /> {/* HOLIDAY */}
        <path d="M110 68Q108 88 90 90" fill="none" stroke="#e53935" strokeWidth="10" strokeLinecap="round" />
        <circle cx="87" cy="90" r="6" fill="#222" />
        <circle cx="108" cy="43" r="14" fill="#f5c6a5" />
        <path d="M95 45Q84 68 104 73Q122 72 119 45Q108 57 95 45Z" fill="#fff" />
        <circle cx="102" cy="40" r="2" fill="#222" />
        <circle cx="94" cy="45" r="3.5" fill="#e8a088" />
        <path d="M94 33Q108 7 138 27L124 36Z" fill="#d32f2f" />
        <rect x="92" y="28" width="33" height="8" rx="4" fill="#fff" />
        <circle cx="139" cy="29" r="6" fill="#fff" />
      </svg>
    </span>
  );
}
