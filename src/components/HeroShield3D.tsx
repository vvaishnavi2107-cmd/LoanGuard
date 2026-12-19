import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface FaceDef {
  indices: number[];
  kind: 'outer' | 'bevel' | 'core';
}

interface Particle {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  phase: number;
}

// Sculpted architectural beveled shield monolith (centered around origin)
function buildShieldGeometry(): { vertices: Vec3[]; faces: FaceDef[]; edges: [number, number][] } {
  const outerProfile: [number, number][] = [
    [0, -1.28],     // 0 top peak
    [0.86, -0.96],  // 1 top right shoulder
    [0.92, -0.18],  // 2 mid right
    [0.64, 0.56],   // 3 lower right
    [0, 1.32],      // 4 bottom tip
    [-0.64, 0.56],  // 5 lower left
    [-0.92, -0.18], // 6 mid left
    [-0.86, -0.96], // 7 top left shoulder
  ];

  const innerScale = 0.64;
  const frontZ = 0.24;
  const ridgeZ = 0.44;
  const backZ = -0.24;
  const backRidgeZ = -0.44;

  const vertices: Vec3[] = [];
  // 0..7 outer front ring
  for (const [x, y] of outerProfile) vertices.push({ x, y, z: frontZ });
  // 8..15 outer back ring
  for (const [x, y] of outerProfile) vertices.push({ x, y, z: backZ });
  // 16..23 inner raised bevel ring (front)
  for (const [x, y] of outerProfile) {
    vertices.push({ x: x * innerScale, y: y * innerScale, z: ridgeZ });
  }
  // 24..31 inner raised bevel ring (back)
  for (const [x, y] of outerProfile) {
    vertices.push({ x: x * innerScale, y: y * innerScale, z: backRidgeZ });
  }
  // 32 front apex center, 33 back apex center
  vertices.push({ x: 0, y: -0.02, z: 0.56 });
  vertices.push({ x: 0, y: -0.02, z: -0.56 });

  const faces: FaceDef[] = [];
  const n = outerProfile.length;

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    // Outer side wall
    faces.push({ indices: [i, next, 8 + next, 8 + i], kind: 'bevel' });
    // Front bevel slope
    faces.push({ indices: [i, next, 16 + next, 16 + i], kind: 'outer' });
    // Back bevel slope
    faces.push({ indices: [8 + next, 8 + i, 24 + i, 24 + next], kind: 'outer' });
    // Front inner prism crystal facet
    faces.push({ indices: [16 + i, 16 + next, 32], kind: 'core' });
    // Back inner prism crystal facet
    faces.push({ indices: [24 + next, 24 + i, 33], kind: 'core' });
  }

  // Crisp architectural wireframe edge pairs
  const edges: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    edges.push([i, next]);
    edges.push([8 + i, 8 + next]);
    edges.push([i, 8 + i]);
    edges.push([16 + i, 16 + next]);
    edges.push([i, 16 + i]);
    edges.push([24 + i, 24 + next]);
    edges.push([8 + i, 24 + i]);
    edges.push([16 + i, 32]);
    edges.push([24 + i, 33]);
  }

  return { vertices, faces, edges };
}

function createParticles(count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 1.25 + ((i * 37) % 100) / 110;
    list.push({
      x: Math.cos(angle) * radius,
      y: ((i * 53) % 100) / 38 - 1.3,
      z: Math.sin(angle) * radius,
      size: 1 + (i % 3) * 0.65,
      speed: 0.25 + ((i * 19) % 10) * 0.035,
      phase: i * 0.7,
    });
  }
  return list;
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // Y rotation
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const y1 = p.y;

  // X rotation
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;
  const x2 = x1;

  // Subtle Z tilt
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x2 * cz - y2 * sz,
    y: x2 * sz + y2 * cz,
    z: z2,
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

const GEOMETRY = buildShieldGeometry();
const PARTICLES = createParticles(22);

interface HeroShield3DProps {
  theme: 'dark' | 'light';
}

export function HeroShield3D({ theme }: HeroShield3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const redrawRef = useRef<(() => void) | null>(null);
  themeRef.current = theme;

  useEffect(() => {
    redrawRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = 320;
    let height = 280;
    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(canvas);

    // Interactive mouse / device-tilt target angles
    let targetPtrX = 0;
    let targetPtrY = 0;
    let ptrX = 0;
    let ptrY = 0;
    let scrollFactor = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      targetPtrX = Math.max(-1, Math.min(1, nx));
      targetPtrY = Math.max(-1, Math.min(1, ny));
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (reducedMotion) return;
      if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
        targetPtrX = Math.max(-1, Math.min(1, e.gamma / 30));
        targetPtrY = Math.max(-1, Math.min(1, (e.beta - 35) / 30));
      }
    };

    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / 520);
    };

    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    motionQuery.addEventListener?.('change', onMotionChange);

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
      const isLight = themeRef.current === 'light';

      // Smooth damped pointer interpolation
      ptrX += (targetPtrX - ptrX) * 0.065;
      ptrY += (targetPtrY - ptrY) * 0.065;

      const rotY = reducedMotion ? -0.42 : Math.sin(elapsed * 0.42) * 0.36 + elapsed * 0.28 + ptrX * 0.52;
      const rotX = reducedMotion ? 0.14 : Math.sin(elapsed * 0.31) * 0.08 + 0.08 - ptrY * 0.34 + scrollFactor * 0.18;
      const rotZ = reducedMotion ? -0.06 : Math.sin(elapsed * 0.23) * 0.05 - ptrX * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5 + (reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 5);
      const scale = Math.min(width, height) * 0.335;
      const fov = 4.2;

      const project = (v: Vec3) => {
        const persp = fov / (fov - v.z);
        return {
          sx: cx + v.x * scale * persp,
          sy: cy + v.y * scale * persp,
          z: v.z,
          persp,
        };
      };

      // Subtle warm atmospheric halo behind shield
      const glow = ctx.createRadialGradient(
        cx + ptrX * 16,
        cy + ptrY * 14,
        scale * 0.08,
        cx,
        cy,
        scale * 1.45
      );
      if (isLight) {
        glow.addColorStop(0, 'rgba(232, 145, 84, 0.24)');
        glow.addColorStop(0.55, 'rgba(133, 38, 22, 0.08)');
        glow.addColorStop(1, 'rgba(133, 38, 22, 0)');
      } else {
        glow.addColorStop(0, 'rgba(232, 145, 84, 0.26)');
        glow.addColorStop(0.45, 'rgba(133, 38, 22, 0.16)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle rotating orbital hairline ring (adds Reflekt prism depth)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotZ * 1.4 + (reducedMotion ? 0.22 : elapsed * 0.08));
      ctx.scale(1, 0.34);
      ctx.beginPath();
      ctx.arc(0, 0, scale * 1.34, 0, Math.PI * 2);
      ctx.strokeStyle = isLight ? 'rgba(133, 38, 22, 0.28)' : 'rgba(232, 145, 84, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Dynamic key light tracking cursor subtly
      const lightDir = normalize({
        x: 0.45 + ptrX * 0.65,
        y: -0.55 + ptrY * 0.5,
        z: 0.9,
      });

      const transformed = GEOMETRY.vertices.map((v) => rotatePoint(v, rotX, rotY, rotZ));
      const projected = transformed.map(project);

      // Back particles
      for (const p of PARTICLES) {
        const angle = elapsed * p.speed + p.phase;
        const pos = rotatePoint(
          {
            x: p.x * Math.cos(angle * 0.35),
            y: p.y + Math.sin(angle) * 0.08,
            z: p.z * Math.cos(angle * 0.22),
          },
          rotX * 0.45,
          rotY * 0.65,
          0
        );
        if (pos.z < 0) {
          const pp = project(pos);
          ctx.fillStyle = isLight ? 'rgba(133, 38, 22, 0.24)' : 'rgba(232, 145, 84, 0.30)';
          ctx.fillRect(pp.sx - p.size * 0.5, pp.sy - p.size * 0.5, p.size, p.size);
        }
      }

      // Depth-sort faces (painter's algorithm)
      const faceList = GEOMETRY.faces.map((face) => {
        const pts3 = face.indices.map((idx) => transformed[idx]);
        const avgZ = pts3.reduce((acc, p) => acc + p.z, 0) / pts3.length;
        const e1 = { x: pts3[1].x - pts3[0].x, y: pts3[1].y - pts3[0].y, z: pts3[1].z - pts3[0].z };
        const e2 = { x: pts3[2].x - pts3[0].x, y: pts3[2].y - pts3[0].y, z: pts3[2].z - pts3[0].z };
        const normal = normalize(cross(e1, e2));
        return { face, avgZ, normal };
      });
      faceList.sort((a, b) => a.avgZ - b.avgZ);

      // Draw translucent refractive glass faces
      for (const { face, normal } of faceList) {
        const ndl = Math.abs(normal.x * lightDir.x + normal.y * lightDir.y + normal.z * lightDir.z);
        const fresnel = Math.pow(1 - Math.abs(normal.z), 1.6);
        const spec = Math.pow(ndl, 6);

        ctx.beginPath();
        face.indices.forEach((idx, i) => {
          const p = projected[idx];
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        });
        ctx.closePath();

        if (isLight) {
          if (face.kind === 'core') {
            ctx.fillStyle = `rgba(232, 145, 84, ${0.14 + ndl * 0.2 + spec * 0.22})`;
          } else if (face.kind === 'bevel') {
            ctx.fillStyle = `rgba(133, 38, 22, ${0.16 + fresnel * 0.16})`;
          } else {
            ctx.fillStyle = `rgba(133, 38, 22, ${0.07 + ndl * 0.11 + fresnel * 0.12})`;
          }
        } else {
          if (face.kind === 'core') {
            ctx.fillStyle = `rgba(232, 145, 84, ${0.08 + ndl * 0.22 + spec * 0.34})`;
          } else if (face.kind === 'bevel') {
            ctx.fillStyle = `rgba(133, 38, 22, ${0.24 + fresnel * 0.22})`;
          } else {
            ctx.fillStyle = `rgba(133, 38, 22, ${0.12 + ndl * 0.14 + fresnel * 0.18})`;
          }
        }
        ctx.fill();

        // Crisp internal glint rim on front-facing prism facets
        if (spec > 0.42) {
          ctx.strokeStyle = isLight
            ? `rgba(255, 213, 169, ${0.4 + spec * 0.35})`
            : `rgba(255, 213, 169, ${0.26 + spec * 0.45})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // Crisp architectural wireframe edges
      for (const [aIdx, bIdx] of GEOMETRY.edges) {
        const pa = projected[aIdx];
        const pb = projected[bIdx];
        const depthAvg = (pa.z + pb.z) * 0.5;
        const frontMix = Math.max(0, Math.min(1, (depthAvg + 0.55) / 1.1));

        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        if (isLight) {
          ctx.strokeStyle = `rgba(133, 38, 22, ${0.18 + frontMix * 0.58})`;
        } else {
          ctx.strokeStyle =
            frontMix > 0.55
              ? `rgba(232, 145, 84, ${0.32 + frontMix * 0.58})`
              : `rgba(133, 38, 22, ${0.3 + frontMix * 0.48})`;
        }
        ctx.lineWidth = frontMix > 0.65 ? 1.15 : 0.7;
        ctx.stroke();
      }

      // Sharp vertex glint ticks on front apex & top peak
      for (const vIdx of [0, 4, 32]) {
        const p = projected[vIdx];
        if (p.z > -0.1) {
          const tick = 3.5;
          ctx.strokeStyle = isLight ? 'rgba(42, 0, 1, 0.75)' : 'rgba(255, 213, 169, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.sx - tick, p.sy);
          ctx.lineTo(p.sx + tick, p.sy);
          ctx.moveTo(p.sx, p.sy - tick);
          ctx.lineTo(p.sx, p.sy + tick);
          ctx.stroke();
        }
      }

      // Foreground amber square particles (strict 0px motif!)
      for (const p of PARTICLES) {
        const angle = elapsed * p.speed + p.phase;
        const pos = rotatePoint(
          {
            x: p.x * Math.cos(angle * 0.35),
            y: p.y + Math.sin(angle) * 0.08,
            z: p.z * Math.cos(angle * 0.22),
          },
          rotX * 0.45,
          rotY * 0.65,
          0
        );
        if (pos.z >= 0) {
          const pp = project(pos);
          ctx.fillStyle = isLight ? 'rgba(133, 38, 22, 0.46)' : 'rgba(255, 213, 169, 0.58)';
          ctx.fillRect(pp.sx - p.size * 0.5, pp.sy - p.size * 0.5, p.size, p.size);
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    redrawRef.current = () => renderFrame(performance.now());

    if (reducedMotion) {
      renderFrame(startTime);
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('scroll', onScroll);
      motionQuery.removeEventListener?.('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="hero-shield-canvas"
      aria-hidden="true"
    />
  );
}
