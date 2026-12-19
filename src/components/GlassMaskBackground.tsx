import { useEffect, useRef } from 'react';

interface GlassMaskBackgroundProps {
  theme: 'dark' | 'light';
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface MaskQuad {
  i0: number;
  i1: number;
  i2: number;
  i3: number;
  isContourRow: boolean;
  isContourCol: boolean;
  isEdge: boolean;
}

function gauss2D(x: number, y: number, cx: number, cy: number, sx: number, sy: number): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

/**
 * Generates an abstract, sculptural 3D human mask mesh (zero external assets/deps).
 * Coordinates span roughly x in [-0.78, 0.78], y in [-1.18, 1.12], z in [-0.3, 0.92].
 */
function buildMaskMesh(cols = 24, rows = 32): {
  vertices: Vec3[];
  quads: MaskQuad[];
  cols: number;
  rows: number;
} {
  const vertices: Vec3[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = top of forehead, 1 = tip of chin
    const yNorm = v * 2 - 1; // -1..1

    // Sculpted cranial-to-chin width envelope
    let widthFactor: number;
    if (yNorm < -0.15) {
      // Forehead dome rounding cleanly at top
      const t = Math.max(0, 1 - Math.pow((yNorm + 0.15) / 0.85, 2));
      widthFactor = Math.pow(t, 0.46) * 0.78;
    } else {
      // Cheeks tapering smoothly into sculpted jawline and chin
      const t = (yNorm + 0.15) / 1.15;
      widthFactor = (1 - 0.84 * Math.pow(t, 1.62)) * 0.78;
    }

    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0..1 left-to-right
      const xNorm = u * 2 - 1; // -1..1
      const x = xNorm * widthFactor;
      const y = yNorm * 1.12 - 0.03;

      // Base cylindrical-dome curvature of a hollow glass mask
      const dome = Math.sqrt(Math.max(0, 1 - xNorm * xNorm * 0.88));
      const verticalCurve = Math.sqrt(Math.max(0, 1 - Math.pow(yNorm * 0.92, 2)));
      let z = dome * verticalCurve * 0.56;

      // Slight receding temples
      z -= (gauss2D(x, y, -0.58, -0.26, 0.24, 0.28) + gauss2D(x, y, 0.58, -0.26, 0.24, 0.28)) * 0.08;

      // Brow ridge
      const brow =
        gauss2D(x, y, -0.28, -0.26, 0.22, 0.09) +
        gauss2D(x, y, 0.28, -0.26, 0.22, 0.09) +
        gauss2D(x, y, 0, -0.25, 0.14, 0.08) * 0.55;
      z += brow * 0.095;

      // Concave eye sockets (soft sculpted shadow basins)
      const leftEye = gauss2D(x, y, -0.27, -0.1, 0.16, 0.105);
      const rightEye = gauss2D(x, y, 0.27, -0.1, 0.16, 0.105);
      z -= (leftEye + rightEye) * 0.155;

      // Subtle upper eyelid rim ridge inside socket
      const leftLid = gauss2D(x, y, -0.27, -0.15, 0.14, 0.035);
      const rightLid = gauss2D(x, y, 0.27, -0.15, 0.14, 0.035);
      z += (leftLid + rightLid) * 0.04;

      // Prominent sculpted nasal bridge, slope, and tip
      const noseBridge = gauss2D(x, y, 0, 0.04, 0.085, 0.26);
      const noseTip = gauss2D(x, y, 0, 0.27, 0.1, 0.095);
      const noseWings =
        gauss2D(x, y, -0.125, 0.29, 0.068, 0.06) +
        gauss2D(x, y, 0.125, 0.29, 0.068, 0.06);
      z += noseBridge * 0.18 + noseTip * 0.19 + noseWings * 0.068;

      // Zygomatic cheekbones
      const cheekL = gauss2D(x, y, -0.39, 0.16, 0.22, 0.16);
      const cheekR = gauss2D(x, y, 0.39, 0.16, 0.22, 0.16);
      z += (cheekL + cheekR) * 0.105;

      // Subtle hollow beneath cheekbones
      const subCheekL = gauss2D(x, y, -0.42, 0.44, 0.2, 0.18);
      const subCheekR = gauss2D(x, y, 0.42, 0.44, 0.2, 0.18);
      z -= (subCheekL + subCheekR) * 0.05;

      // Philtrum dip & sculpted lips
      const philtrum = gauss2D(x, y, 0, 0.41, 0.042, 0.06);
      const upperLip =
        gauss2D(x, y, -0.08, 0.51, 0.09, 0.042) +
        gauss2D(x, y, 0.08, 0.51, 0.09, 0.042);
      const mouthLine = gauss2D(x, y, 0, 0.56, 0.19, 0.025);
      const lowerLip = gauss2D(x, y, 0, 0.625, 0.15, 0.052);
      z += -philtrum * 0.032 + upperLip * 0.062 - mouthLine * 0.062 + lowerLip * 0.078;

      // Chin dip and rounded chin apex
      const chinDip = gauss2D(x, y, 0, 0.72, 0.16, 0.055);
      const chin = gauss2D(x, y, 0, 0.87, 0.17, 0.15);
      z += -chinDip * 0.035 + chin * 0.088;

      // Taper outer rim softly backward so mask reads as thin carved glass
      const edgeDist = Math.abs(xNorm);
      if (edgeDist > 0.86) {
        const pull = (edgeDist - 0.86) / 0.14;
        z -= pull * pull * 0.09;
      }

      vertices.push({ x, y, z });
    }
  }

  const quads: MaskQuad[] = [];
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i0 = r * stride + c;
      const i1 = i0 + 1;
      const i2 = i0 + stride + 1;
      const i3 = i0 + stride;
      quads.push({
        i0,
        i1,
        i2,
        i3,
        isContourRow: r % 3 === 0,
        isContourCol: c % 4 === 0,
        isEdge: r === 0 || r === rows - 1 || c === 0 || c === cols - 1,
      });
    }
  }

  return { vertices, quads, cols, rows };
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const y1 = p.y;

  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;

  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x1 * cz - y2 * sz,
    y: x1 * sz + y2 * cz,
    z: z2,
  };
}

function normalizeVec(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function clamp01(val: number): number {
  return val < 0 ? 0 : val > 1 ? 1 : val;
}

export function GlassMaskBackground({ theme }: GlassMaskBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    redrawRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mesh = buildMaskMesh(24, 32);

    // Subtle drifting refractive dust motes around the sculpture
    const motes = Array.from({ length: 26 }, (_, i) => ({
      angle: (i / 26) * Math.PI * 2,
      radius: 0.92 + ((i * 29) % 100) / 140,
      yOffset: ((i * 47) % 100) / 48 - 1.04,
      speed: 0.14 + ((i * 13) % 10) * 0.022,
      size: 0.9 + (i % 3) * 0.65,
      indigo: i % 3 === 0,
    }));

    const keyLight = normalizeVec({ x: 0.72, y: -0.44, z: 0.68 }); // fiery ember / peach
    const rimLight = normalizeVec({ x: -0.82, y: -0.25, z: 0.56 }); // electric indigo
    const fillLight = normalizeVec({ x: 0.12, y: 0.85, z: 0.42 }); // warm bounce from caustics
    const viewDir: Vec3 = { x: 0, y: 0, z: 1 };

    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let width = 1;
    let height = 1;
    let rafId = 0;
    let startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number) => {
      const isDark = themeRef.current === 'dark';
      const elapsed = (now - startTime) * 0.001;

      smoothMouseX += (targetMouseX - smoothMouseX) * 0.05;
      smoothMouseY += (targetMouseY - smoothMouseY) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Position upper-right/center on desktop so the sculpture emerges cinematically behind cards
      const isWide = width >= 900;
      const cx = isWide ? width * 0.62 : width * 0.5;
      const cy = isWide ? height * 0.47 : height * 0.44;
      const scale = Math.min(width, height) * (isWide ? 0.36 : 0.34);
      const fov = 3.8;

      // Slow hypnotic 3D yaw rotation + gentle resting pitch & float
      const rotY = motionQuery.matches
        ? -0.34
        : elapsed * 0.24 + smoothMouseX * 0.22;
      const rotX = motionQuery.matches
        ? 0.08
        : 0.08 + Math.sin(elapsed * 0.32) * 0.05 + smoothMouseY * 0.14;
      const rotZ = motionQuery.matches ? -0.04 : -0.03 + Math.sin(elapsed * 0.22) * 0.025;
      const floatY = motionQuery.matches ? 0 : Math.sin(elapsed * 0.55) * 0.035;

      // 1. Subtle glass caustic light leaking underneath the sculpture
      const causticY = cy + scale * 1.18;
      const causticGrad = ctx.createRadialGradient(cx, causticY, 6, cx, causticY, scale * 1.25);
      if (isDark) {
        causticGrad.addColorStop(0, 'rgba(232, 93, 42, 0.34)');
        causticGrad.addColorStop(0.32, 'rgba(245, 155, 107, 0.16)');
        causticGrad.addColorStop(0.65, 'rgba(93, 107, 255, 0.12)');
        causticGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
      } else {
        causticGrad.addColorStop(0, 'rgba(232, 93, 42, 0.18)');
        causticGrad.addColorStop(0.55, 'rgba(93, 107, 255, 0.08)');
        causticGrad.addColorStop(1, 'rgba(255, 213, 169, 0)');
      }
      ctx.save();
      ctx.translate(cx, causticY);
      ctx.scale(1.35, 0.36);
      ctx.translate(-cx, -causticY);
      ctx.fillStyle = causticGrad;
      ctx.beginPath();
      ctx.arc(cx, causticY, scale * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ambient internal refraction halo behind the mask
      const haloGrad = ctx.createRadialGradient(
        cx + Math.sin(rotY) * scale * 0.18,
        cy - scale * 0.08,
        scale * 0.12,
        cx,
        cy,
        scale * 1.38
      );
      if (isDark) {
        haloGrad.addColorStop(0, 'rgba(232, 93, 42, 0.20)');
        haloGrad.addColorStop(0.45, 'rgba(93, 107, 255, 0.13)');
        haloGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
      } else {
        haloGrad.addColorStop(0, 'rgba(232, 93, 42, 0.10)');
        haloGrad.addColorStop(0.55, 'rgba(93, 107, 255, 0.06)');
        haloGrad.addColorStop(1, 'rgba(255, 213, 169, 0)');
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.38, 0, Math.PI * 2);
      ctx.fill();

      // Transform and project all mask vertices
      const transformed: Vec3[] = new Array(mesh.vertices.length);
      const projected: { x: number; y: number; z: number }[] = new Array(mesh.vertices.length);

      for (let i = 0; i < mesh.vertices.length; i++) {
        const rp = rotatePoint(mesh.vertices[i], rotX, rotY, rotZ);
        rp.y += floatY;
        transformed[i] = rp;
        const pScale = fov / (fov - rp.z);
        projected[i] = {
          x: cx + rp.x * scale * pScale,
          y: cy + rp.y * scale * pScale,
          z: rp.z,
        };
      }

      // Compute depth-sorted visible/back translucent glass quads
      const drawList: {
        q: MaskQuad;
        depth: number;
        normal: Vec3;
      }[] = [];

      for (const q of mesh.quads) {
        const a = transformed[q.i0];
        const b = transformed[q.i1];
        const c = transformed[q.i2];
        const d = transformed[q.i3];
        const e1 = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
        const e2 = { x: d.x - a.x, y: d.y - a.y, z: d.z - a.z };
        // Normal oriented outward from front of face
        const n = normalizeVec({
          x: e1.y * e2.z - e1.z * e2.y,
          y: e1.z * e2.x - e1.x * e2.z,
          z: e1.x * e2.y - e1.y * e2.x,
        });
        const avgZ = (a.z + b.z + c.z + d.z) * 0.25;
        drawList.push({ q, depth: avgZ, normal: n });
      }

      // Sort back-to-front for crisp translucent glass layering
      drawList.sort((a, b) => a.depth - b.depth);

      // 2. Draw frosted translucent glass facets
      for (const item of drawList) {
        const { q, normal } = item;
        const p0 = projected[q.i0];
        const p1 = projected[q.i1];
        const p2 = projected[q.i2];
        const p3 = projected[q.i3];

        // Two-sided normal so back of hollow glass mask refracts softly when rotating
        const nz = normal.z;
        const faceN = nz >= 0 ? normal : { x: -normal.x, y: -normal.y, z: -normal.z };
        const frontFacing = nz >= 0;

        const ndv = Math.abs(dot(faceN, viewDir));
        const fresnel = Math.pow(1 - clamp01(ndv), 2.1);

        const diffKey = clamp01(dot(faceN, keyLight));
        const diffRim = clamp01(dot(faceN, rimLight));
        const diffFill = clamp01(dot(faceN, fillLight));

        // Half-vectors for crisp glass specular sheen
        const hKey = normalizeVec({ x: keyLight.x, y: keyLight.y, z: keyLight.z + 1 });
        const specKey = Math.pow(clamp01(dot(faceN, hKey)), 18);
        const hRim = normalizeVec({ x: rimLight.x, y: rimLight.y, z: rimLight.z + 1 });
        const specRim = Math.pow(clamp01(dot(faceN, hRim)), 14);

        // Blend fiery ember (#E85D2A), peach (#F59B6B), and electric indigo (#5D6BFF)
        const rCol = Math.round(
          22 +
            diffKey * 210 +
            specKey * 245 * 0.45 +
            diffRim * 93 * 0.65 +
            specRim * 155 * 0.35 +
            diffFill * 90
        );
        const gCol = Math.round(
          16 +
            diffKey * 96 +
            specKey * 165 * 0.48 +
            diffRim * 107 * 0.62 +
            specRim * 165 * 0.32 +
            diffFill * 46
        );
        const bCol = Math.round(
          28 +
            diffKey * 46 +
            specKey * 120 * 0.36 +
            diffRim * 255 * 0.92 +
            specRim * 255 * 0.58 +
            diffFill * 32
        );

        const cr = Math.min(255, rCol);
        const cg = Math.min(255, gCol);
        const cb = Math.min(255, bCol);

        const baseAlpha = frontFacing ? 0.14 : 0.06;
        const alpha = clamp01(
          baseAlpha +
            fresnel * (isDark ? 0.42 : 0.22) +
            specKey * 0.32 +
            specRim * 0.28
        );

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        ctx.fill();

        // Crisp refractive contour lines & silhouette rim
        if (q.isEdge || q.isContourRow || q.isContourCol) {
          const lineAlpha = q.isEdge
            ? 0.52 + fresnel * 0.36
            : frontFacing
              ? 0.14 + fresnel * 0.34
              : 0.05 + fresnel * 0.12;
          const isIndigoSide = faceN.x < 0.04;
          ctx.strokeStyle = isIndigoSide
            ? `rgba(93, 107, 255, ${lineAlpha.toFixed(3)})`
            : `rgba(245, 155, 107, ${lineAlpha.toFixed(3)})`;
          ctx.lineWidth = q.isEdge ? 1.35 : 0.7;
          ctx.stroke();
        }
      }

      // 3. Chromatic Aberration Silhouette & Contour Passes (offset ember + indigo glass edge)
      const stride = mesh.cols + 1;
      const drawRibbonPath = (dx: number, dy: number, strokeStyle: string, lineWidth: number) => {
        ctx.beginPath();
        // Left & right outer rim silhouettes
        for (let r = 0; r <= mesh.rows; r++) {
          const p = projected[r * stride];
          if (r === 0) ctx.moveTo(p.x + dx, p.y + dy);
          else ctx.lineTo(p.x + dx, p.y + dy);
        }
        for (let r = 0; r <= mesh.rows; r++) {
          const p = projected[r * stride + mesh.cols];
          if (r === 0) ctx.moveTo(p.x + dx, p.y + dy);
          else ctx.lineTo(p.x + dx, p.y + dy);
        }
        // Central nose-bridge profile curve
        const midCol = Math.floor(mesh.cols / 2);
        for (let r = 0; r <= mesh.rows; r++) {
          const p = projected[r * stride + midCol];
          if (r === 0) ctx.moveTo(p.x + dx, p.y + dy);
          else ctx.lineTo(p.x + dx, p.y + dy);
        }
        // Horizontal brow & cheekbone refractive ribs
        for (const ribRow of [10, 14, 19, 25]) {
          if (ribRow > mesh.rows) continue;
          for (let c = 0; c <= mesh.cols; c++) {
            const p = projected[ribRow * stride + c];
            if (c === 0) ctx.moveTo(p.x + dx, p.y + dy);
            else ctx.lineTo(p.x + dx, p.y + dy);
          }
        }
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      drawRibbonPath(
        3.2,
        -0.8,
        isDark ? 'rgba(232, 93, 42, 0.34)' : 'rgba(232, 93, 42, 0.18)',
        1.15
      );
      drawRibbonPath(
        -3.2,
        0.8,
        isDark ? 'rgba(93, 107, 255, 0.36)' : 'rgba(93, 107, 255, 0.18)',
        1.15
      );
      drawRibbonPath(
        0,
        0,
        isDark ? 'rgba(245, 155, 107, 0.24)' : 'rgba(245, 155, 107, 0.12)',
        0.8
      );

      // 4. Orbiting luminous micro-motes
      for (const mote of motes) {
        const ang = mote.angle + (motionQuery.matches ? 0 : elapsed * mote.speed);
        const mp = rotatePoint(
          {
            x: Math.cos(ang) * mote.radius,
            y: mote.yOffset + Math.sin(ang * 1.4) * 0.08,
            z: Math.sin(ang) * mote.radius * 0.72,
          },
          rotX * 0.4,
          rotY * 0.35,
          0
        );
        const ps = fov / (fov - mp.z);
        const px = cx + mp.x * scale * ps;
        const py = cy + mp.y * scale * ps;
        const mAlpha = clamp01(0.2 + (mp.z + 0.8) * 0.3);
        ctx.fillStyle = mote.indigo
          ? `rgba(93, 107, 255, ${mAlpha.toFixed(3)})`
          : `rgba(245, 155, 107, ${mAlpha.toFixed(3)})`;
        ctx.fillRect(px, py, mote.size, mote.size);
      }
    };

    const tick = (now: number) => {
      drawFrame(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onResize = () => {
      resize();
      if (motionQuery.matches) drawFrame(performance.now());
    };

    redrawRef.current = () => drawFrame(performance.now());
    resize();
    drawFrame(performance.now());

    window.addEventListener('resize', onResize);
    if (!motionQuery.matches) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div
      className="glass-mask-backdrop"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="glass-mask-canvas" />
    </div>
  );
}
