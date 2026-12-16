import {motion, useReducedMotion} from 'motion/react';
import React, {useCallback, useEffect, useRef, useState} from 'react';

interface TransparentShellJarProps {
  shellCount: number;
  compact?: boolean;
  canShake?: boolean;
  isLocked?: boolean;
  shakeSignal?: {nonce: number; x: number; y: number};
  onShakeTrigger?: (intensity?: number, dirX?: number, dirY?: number) => void;
  onCollision?: (
    kind: 'wall' | 'shell',
    shellIndex: number,
    intensity: number,
  ) => void;
}

type ShellVariant =
  | 'scallop'
  | 'spiral'
  | 'clam'
  | 'cowrie'
  | 'auger'
  | 'nautilus';

interface ShellPlacement {
  x: number;
  y: number;
  rotate: number;
  variant: ShellVariant;
  scale: number;
}

interface ShellBody {
  idx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotate: number;
  vr: number;
  variant: ShellVariant;
  scale: number;
  droppingUntil: number;
}

// Deterministic natural resting coordinates inside the jar (viewBox 0 0 240 290)
const SHELL_SLOTS: ShellPlacement[] = [
  {x: 82, y: 232, rotate: -14, variant: 'scallop', scale: 1.0},
  {x: 124, y: 235, rotate: 9, variant: 'cowrie', scale: 0.98},
  {x: 162, y: 230, rotate: 18, variant: 'spiral', scale: 1.02},
  {x: 102, y: 207, rotate: -18, variant: 'auger', scale: 0.98},
  {x: 145, y: 207, rotate: -11, variant: 'nautilus', scale: 0.98},
  {x: 78, y: 184, rotate: 22, variant: 'clam', scale: 0.94},
  {x: 122, y: 182, rotate: -6, variant: 'scallop', scale: 0.98},
  {x: 163, y: 183, rotate: -19, variant: 'cowrie', scale: 0.96},
  {x: 98, y: 158, rotate: 15, variant: 'nautilus', scale: 0.96},
  {x: 142, y: 157, rotate: 24, variant: 'auger', scale: 0.96},
];

function SeashellGlyph({variant}: {variant: ShellVariant}) {
  if (variant === 'scallop') {
    return (
      <g>
        <path
          d="M-16 4 C-18 -10 -9 -17 0 -17 C9 -17 18 -10 16 4 C13 10 7 12 4 15 L-4 15 C-7 12 -13 10 -16 4 Z"
          fill="var(--md-shell-fill-scallop)"
          stroke="var(--md-shell-stroke)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M0 -16 V14 M-7 -14 L-3 14 M7 -14 L3 14 M-13 -8 L-5 12 M13 -8 L5 12"
          stroke="var(--md-shell-ridge)"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (variant === 'spiral') {
    return (
      <g>
        <path
          d="M-15 6 C-16 -5 -5 -16 3 -17 C9 -18 14 -12 13 -5 C13 4 7 13 -2 15 C-10 17 -15 12 -15 6 Z"
          fill="var(--md-shell-fill-spiral)"
          stroke="var(--md-shell-stroke)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M-8 6 C-3 3 2 -3 5 -11 M-11 0 C-5 -3 0 -8 2 -14 M-3 11 C3 8 8 2 10 -5"
          stroke="var(--md-shell-ridge)"
          strokeWidth="1.15"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  if (variant === 'cowrie') {
    return (
      <g>
        <ellipse
          cx="0"
          cy="0"
          rx="12"
          ry="16.5"
          fill="var(--md-shell-fill-cowrie)"
          stroke="var(--md-shell-stroke)"
          strokeWidth="1.6"
        />
        <path
          d="M-6 -10 C-7 -4 -7 4 -6 10 M6 -10 C7 -4 7 4 6 10"
          stroke="var(--md-shell-ridge-soft)"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 -13 V13"
          stroke="var(--md-shell-stroke-deep)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M-2.5 -8 H2.5 M-3 -3 H3 M-3 2 H3 M-2.5 7 H2.5"
          stroke="var(--md-shell-ridge)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (variant === 'auger') {
    return (
      <g>
        <path
          d="M0 -18 L10 9 C11 14 6 17 0 17 C-6 17 -11 14 -10 9 Z"
          fill="var(--md-shell-fill-auger)"
          stroke="var(--md-shell-stroke)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M-4 -7 C-1 -5 2 -5 4 -7 M-6 -1 C-2 2 2 2 6 -1 M-8 5 C-3 8 3 8 8 5 M-9 11 C-3 13 3 13 9 11"
          stroke="var(--md-shell-ridge)"
          strokeWidth="1.15"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  if (variant === 'nautilus') {
    return (
      <g>
        <path
          d="M-14 3 C-16 -7 -8 -15 2 -15 C11 -15 16 -8 15 1 C14 10 6 15 -3 15 C-10 15 -13 10 -14 3 Z"
          fill="var(--md-shell-fill-nautilus)"
          stroke="var(--md-shell-stroke)"
          strokeWidth="1.6"
        />
        <path
          d="M-1 2 C-1 -2 3 -3 5 -1 C7 2 5 7 0 8 C-6 9 -10 4 -9 -3 C-8 -10 -1 -13 5 -12"
          stroke="var(--md-shell-ridge)"
          strokeWidth="1.25"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="0" cy="1" r="1.8" fill="var(--md-shell-ridge)" />
      </g>
    );
  }

  return (
    <g>
      <path
        d="M-17 2 C-17 -9 -8 -14 0 -14 C8 -14 17 -9 17 2 C17 10 9 14 0 14 C-9 14 -17 10 -17 2 Z"
        fill="var(--md-shell-fill-clam)"
        stroke="var(--md-shell-stroke)"
        strokeWidth="1.6"
      />
      <path
        d="M-11 -6 C-6 2 6 2 11 -6 M-14 0 C-7 8 7 8 14 0"
        stroke="var(--md-shell-ridge-soft)"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const SHELL_COLLISION_DIAMETER = 29;
const DEFAULT_GRAVITY = {gx: 0, gy: 0.42};

export const TransparentShellJar: React.FC<TransparentShellJarProps> = ({
  shellCount,
  compact = false,
  canShake = false,
  isLocked = false,
  shakeSignal,
  onShakeTrigger,
  onCollision,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const clampedCount = Math.min(10, Math.max(0, shellCount));

  const svgRef = useRef<SVGSVGElement | null>(null);
  const shellGroupRefs = useRef<Array<SVGGElement | null>>([]);
  const bodiesRef = useRef<ShellBody[]>([]);
  const rafRef = useRef<number | null>(null);
  const mountedInitializedRef = useRef(false);
  const lastNonceRef = useRef(0);
  const canShakeRef = useRef(canShake);
  const isLockedRef = useRef(isLocked);
  const onCollisionRef = useRef(onCollision);
  const quietFramesRef = useRef(0);
  const lockedAtRef = useRef<number | null>(null);

  const [shakeActive, setShakeActive] = useState(false);

  const dragRef = useRef({
    active: false,
    lastClientX: 0,
    lastClientY: 0,
    lastSvgX: 120,
    lastSvgY: 180,
    totalDist: 0,
  });

  useEffect(() => {
    canShakeRef.current = canShake;
  }, [canShake]);

  useEffect(() => {
    isLockedRef.current = isLocked;
    if (isLocked) {
      dragRef.current.active = false;
      quietFramesRef.current = 0;
      lockedAtRef.current = performance.now();
    } else {
      lockedAtRef.current = null;
    }
  }, [isLocked]);

  useEffect(() => {
    onCollisionRef.current = onCollision;
  }, [onCollision]);

  const paintBodiesToDom = useCallback(() => {
    const bodies = bodiesRef.current;
    for (let i = 0; i < bodies.length; i++) {
      const el = shellGroupRefs.current[i];
      const b = bodies[i];
      if (el && b) {
        el.setAttribute(
          'transform',
          `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rotate.toFixed(1)}) scale(${b.scale})`,
        );
      }
    }
  }, []);

  const stepPhysics = useCallback(() => {
    const bodies = bodiesRef.current;
    if (bodies.length === 0) {
      rafRef.current = null;
      return;
    }

    const now = performance.now();
    const locked = isLockedRef.current;
    const isSettlingDrop = bodies.some((b) => now < b.droppingUntil);
    const {gx, gy} = DEFAULT_GRAVITY;

    // Gradual braking: stronger viscous damping when jar is locked or after manipulation ends
    const linearDamp = locked ? 0.76 : dragRef.current.active ? 0.91 : 0.88;
    const rotDamp = locked ? 0.72 : 0.83;
    const effectiveGy = locked && !isSettlingDrop ? gy * 0.55 : gy;

    const prevStates = bodies.map((b) => ({x: b.x, y: b.y, rotate: b.rotate}));

    // 1. Integrate forces & wall collisions
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      b.vx = Math.max(-14, Math.min(14, (b.vx + gx) * linearDamp));
      b.vy = Math.max(-14, Math.min(14, (b.vy + effectiveGy) * linearDamp));
      b.vr = Math.max(-18, Math.min(18, b.vr * rotDamp));

      b.x += b.vx;
      b.y += b.vy;
      b.rotate += b.vr;

      const minX = b.y < 108 ? 79 : 69;
      const maxX = b.y < 108 ? 161 : 171;
      const minY = 82;
      const maxY = 238;

      if (b.x < minX) {
        const impact = Math.abs(b.vx);
        b.x = minX;
        b.vx = impact > 1.1 && !locked ? impact * 0.34 : 0;
        b.vy *= 0.82;
        b.vr += b.vy * 0.16;
        if (impact > 1.35 && !locked && now > b.droppingUntil) {
          onCollisionRef.current?.(
            'wall',
            b.idx + 1,
            Math.min(0.85, impact / 10),
          );
        }
      } else if (b.x > maxX) {
        const impact = Math.abs(b.vx);
        b.x = maxX;
        b.vx = impact > 1.1 && !locked ? -impact * 0.34 : 0;
        b.vy *= 0.82;
        b.vr -= b.vy * 0.16;
        if (impact > 1.35 && !locked && now > b.droppingUntil) {
          onCollisionRef.current?.(
            'wall',
            b.idx + 1,
            Math.min(0.85, impact / 10),
          );
        }
      }

      if (b.y >= maxY) {
        const impact = Math.abs(b.vy);
        b.y = maxY;
        // Inelastic contact below threshold stops micro-bouncing on floor
        b.vy = impact > 1.45 && !locked ? -impact * 0.24 : 0;
        b.vx *= locked ? 0.62 : 0.76;
        b.vr *= 0.65;
        if (impact > 1.65 && !locked && now > b.droppingUntil) {
          onCollisionRef.current?.(
            'wall',
            b.idx + 1,
            Math.min(0.82, impact / 11),
          );
        }
      } else if (b.y < minY) {
        const impact = Math.abs(b.vy);
        b.y = minY;
        b.vy = impact > 1.2 && !locked ? impact * 0.26 : 0;
        if (impact > 1.5 && !locked && now > b.droppingUntil) {
          onCollisionRef.current?.(
            'wall',
            b.idx + 1,
            Math.min(0.75, impact / 11),
          );
        }
      }
    }

    // 2. Shell-to-shell collisions & natural inelastic stacking
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);

          if (dist < SHELL_COLLISION_DIAMETER) {
            if (dist < 0.01) {
              dx = (j % 2 === 0 ? 1 : -1) * 0.5;
              dy = -0.5;
              dist = Math.hypot(dx, dy);
            }
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (SHELL_COLLISION_DIAMETER - dist) * 0.5;

            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            if (pass === 0) {
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const relVn = rvx * nx + rvy * ny;

              if (relVn < 0) {
                const speed = Math.abs(relVn);
                const restitution = speed > 1.2 && !locked ? 0.24 : 0;
                const impulse = -(1 + restitution) * relVn * 0.5;
                a.vx -= impulse * nx;
                a.vy -= impulse * ny;
                b.vx += impulse * nx;
                b.vy += impulse * ny;

                // Tangential contact friction prevents stacked shells from sliding forever
                const tx = -ny;
                const ty = nx;
                const relVt = rvx * tx + rvy * ty;
                const friction = locked ? 0.28 : 0.16;
                a.vx += relVt * friction * tx;
                a.vy += relVt * friction * ty;
                b.vx -= relVt * friction * tx;
                b.vy -= relVt * friction * ty;
                a.vr -= relVt * 0.08;
                b.vr += relVt * 0.08;

                if (
                  speed > 1.3 &&
                  !locked &&
                  now > a.droppingUntil &&
                  now > b.droppingUntil
                ) {
                  onCollisionRef.current?.(
                    'shell',
                    Math.max(a.idx, b.idx) + 1,
                    Math.min(0.8, speed / 9.5),
                  );
                }
              }
            }
          }
        }
      }
    }

    // Re-clamp walls & compute true displacement after resolution
    let maxDisplacement = 0;
    let maxHorizontalSpeed = 0;

    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const prev = prevStates[i];
      const minX = b.y < 108 ? 79 : 69;
      const maxX = b.y < 108 ? 161 : 171;
      if (b.x < minX) b.x = minX;
      if (b.x > maxX) b.x = maxX;
      if (b.y > 238) b.y = 238;
      if (b.y < 82) b.y = 82;

      const disp =
        Math.hypot(b.x - prev.x, b.y - prev.y) +
        Math.abs(b.rotate - prev.rotate) * 0.06;
      if (disp > maxDisplacement) maxDisplacement = disp;

      const hSpeed = Math.abs(b.vx);
      if (hSpeed > maxHorizontalSpeed) maxHorizontalSpeed = hSpeed;

      // Gradually damp micro-drift when barely moving
      if (disp < 0.08) {
        b.vx *= 0.4;
        b.vy = Math.min(b.vy, 0.08) * 0.4;
        b.vr *= 0.4;
      }
    }

    paintBodiesToDom();

    const lockDurationElapsed =
      !isSettlingDrop &&
      locked &&
      lockedAtRef.current !== null &&
      now - lockedAtRef.current > 520;

    if (
      !dragRef.current.active &&
      !isSettlingDrop &&
      ((maxDisplacement < 0.12 && maxHorizontalSpeed < 0.14) ||
        lockDurationElapsed)
    ) {
      quietFramesRef.current += 1;
    } else {
      quietFramesRef.current = 0;
    }

    if (quietFramesRef.current >= 5 || lockDurationElapsed) {
      for (const b of bodies) {
        b.vx = 0;
        b.vy = 0;
        b.vr = 0;
      }
      quietFramesRef.current = 0;
      rafRef.current = null;
    } else {
      rafRef.current = window.requestAnimationFrame(stepPhysics);
    }
  }, [paintBodiesToDom]);

  const ensurePhysicsRunning = useCallback(() => {
    if (prefersReducedMotion) return;
    quietFramesRef.current = 0;
    if (rafRef.current === null && bodiesRef.current.length > 0) {
      rafRef.current = window.requestAnimationFrame(stepPhysics);
    }
  }, [prefersReducedMotion, stepPhysics]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Synchronize shell bodies when shellCount changes
  useEffect(() => {
    const existing = bodiesRef.current;

    if (!mountedInitializedRef.current) {
      mountedInitializedRef.current = true;
      bodiesRef.current = SHELL_SLOTS.slice(0, clampedCount).map((slot, idx) => ({
        idx,
        x: slot.x,
        y: slot.y,
        vx: 0,
        vy: 0,
        rotate: slot.rotate,
        vr: 0,
        variant: slot.variant,
        scale: slot.scale,
        droppingUntil: 0,
      }));
      paintBodiesToDom();
      return;
    }

    if (clampedCount < existing.length) {
      bodiesRef.current = existing.slice(0, clampedCount);
      paintBodiesToDom();
      if (clampedCount > 0) {
        ensurePhysicsRunning();
      }
      return;
    }

    if (clampedCount > existing.length) {
      const now = performance.now();
      const next = [...existing];
      for (let i = existing.length; i < clampedCount; i++) {
        const slot = SHELL_SLOTS[i];
        next.push({
          idx: i,
          x: prefersReducedMotion ? slot.x : 120 + (i % 2 === 0 ? -8 : 8),
          y: prefersReducedMotion ? slot.y : 44,
          vx: prefersReducedMotion ? 0 : (slot.x - 120) * 0.045,
          vy: prefersReducedMotion ? 0 : 2.6,
          rotate: slot.rotate + (prefersReducedMotion ? 0 : -18),
          vr: prefersReducedMotion ? 0 : 1.8,
          variant: slot.variant,
          scale: slot.scale,
          droppingUntil: prefersReducedMotion ? 0 : now + 460,
        });
      }
      bodiesRef.current = next;
      if (isLockedRef.current) {
        lockedAtRef.current = now + 480;
      }
      paintBodiesToDom();
      ensurePhysicsRunning();
    }
  }, [clampedCount, prefersReducedMotion, paintBodiesToDom, ensurePhysicsRunning]);

  // Apply directional shake impulse when user taps or presses Enter on jar
  const nonce = shakeSignal?.nonce ?? 0;
  useEffect(() => {
    if (nonce <= 0 || nonce === lastNonceRef.current) return;
    lastNonceRef.current = nonce;
    if (prefersReducedMotion || bodiesRef.current.length === 0) return;

    setShakeActive(true);
    const timer = window.setTimeout(() => setShakeActive(false), 150);

    const sx = shakeSignal?.x ?? 1;
    const sy = shakeSignal?.y ?? -0.4;
    const bodies = bodiesRef.current;

    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const seed = nonce * 1.9 + i * 2.47;
      b.vx += sx * 6.4 + Math.sin(seed * 3.3) * 3.8;
      b.vy += sy * 5.2 - 3.6 - Math.abs(Math.cos(seed * 2.7)) * 4.2;
      b.vr += Math.sin(seed * 4.1) * 10;
    }

    ensurePhysicsRunning();
    return () => window.clearTimeout(timer);
  }, [nonce, shakeSignal, prefersReducedMotion, ensurePhysicsRunning]);

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return {x: 120, y: 180};
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return {x: 120, y: 180};
    return {
      x: ((clientX - rect.left) / rect.width) * 240,
      y: ((clientY - rect.top) / rect.height) * 290,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canShakeRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture issues
    }
    const svgPos = getSvgCoords(e.clientX, e.clientY);
    dragRef.current = {
      active: true,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastSvgX: svgPos.x,
      lastSvgY: svgPos.y,
      totalDist: 0,
    };

    // Light touch nudge on initial press so pressing feels responsive
    if (!prefersReducedMotion) {
      for (const b of bodiesRef.current) {
        const dx = b.x - svgPos.x;
        const dy = b.y - svgPos.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 46) {
          const push = (1 - dist / 46) * 2.6;
          const nx = dist > 0.1 ? dx / dist : 0.4;
          const ny = dist > 0.1 ? dy / dist : -0.8;
          b.vx += nx * push;
          b.vy += ny * push - 0.9;
        }
      }
      ensurePhysicsRunning();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || !canShakeRef.current) return;

    const clientDx = e.clientX - drag.lastClientX;
    const clientDy = e.clientY - drag.lastClientY;
    drag.totalDist += Math.hypot(clientDx, clientDy);
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    const svgPos = getSvgCoords(e.clientX, e.clientY);
    const svgDx = Math.max(-24, Math.min(24, svgPos.x - drag.lastSvgX));
    const svgDy = Math.max(-24, Math.min(24, svgPos.y - drag.lastSvgY));
    drag.lastSvgX = svgPos.x;
    drag.lastSvgY = svgPos.y;

    if (Math.hypot(svgDx, svgDy) < 0.8) return;

    if (!prefersReducedMotion) {
      const bodies = bodiesRef.current;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const rx = b.x - svgPos.x;
        const ry = b.y - svgPos.y;
        const dist = Math.hypot(rx, ry);

        if (dist < 82) {
          const w = Math.pow(1 - dist / 82, 1.1);
          const nx = dist > 0.5 ? rx / dist : 0;
          const ny = dist > 0.5 ? ry / dist : -1;
          b.vx += svgDx * w * 0.78 + nx * 1.9 * w;
          b.vy += svgDy * w * 0.78 + ny * 1.6 * w - 0.65 * w;
          b.vr += (svgDx * 0.5 - svgDy * 0.25) * w;
        } else {
          // Gentle jar-wide swirl when stirring outside immediate shell radius
          b.vx += svgDx * 0.14;
          b.vy -= Math.abs(svgDy) * 0.08;
        }
      }
      ensurePhysicsRunning();
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const wasTap = drag.totalDist < 10;
    drag.active = false;

    if (wasTap && canShakeRef.current) {
      const dirSign = nonce % 2 === 0 ? 1 : -1;
      onShakeTrigger?.(0.95, dirSign, -0.45);
    }
  };

  const handlePointerCancel = () => {
    dragRef.current.active = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canShake) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const dirSign = nonce % 2 === 0 ? 1 : -1;
      onShakeTrigger?.(0.95, dirSign, -0.45);
    }
  };

  const jarShakeOffset =
    shakeActive && shakeSignal && !prefersReducedMotion
      ? {
          x: shakeSignal.x * 10,
          y: shakeSignal.y * 4.5,
          rotate: shakeSignal.x * 4,
        }
      : {x: 0, y: 0, rotate: 0};

  const visibleSlots = SHELL_SLOTS.slice(0, clampedCount);

  return (
    <div className="flex flex-col items-center">
      <motion.div
        animate={jarShakeOffset}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 16,
          mass: 0.7,
        }}
        tabIndex={canShake ? 0 : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        aria-label={
          canShake
            ? `Interactive glass jar with ${shellCount} ${shellCount === 1 ? 'seashell' : 'seashells'}. Drag through the jar to mix shells, tap to shake, or press Enter.`
            : undefined
        }
        className={`relative flex items-center justify-center rounded-3xl ${
          compact
            ? 'w-[212px] h-[256px] sm:w-[229px] sm:h-[273px] max-w-full'
            : 'w-[229px] h-[273px] sm:w-[247px] sm:h-[300px] lg:w-[317px] lg:h-[379px] max-w-full'
        } ${
          canShake
            ? 'cursor-grab active:cursor-grabbing touch-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]'
            : ''
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 240 290"
          className="w-full h-full overflow-visible pointer-events-none"
          role="img"
          aria-label={`Glass jar holding ${shellCount} ${shellCount === 1 ? 'seashell' : 'seashells'}`}
        >
          <defs>
            <linearGradient id="glassBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--md-jar-fill-edge)" />
              <stop offset="18%" stopColor="var(--md-jar-fill-mid)" />
              <stop offset="82%" stopColor="var(--md-jar-fill-mid)" />
              <stop offset="100%" stopColor="var(--md-jar-fill-edge)" />
            </linearGradient>
            <linearGradient id="glassRim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--md-jar-rim-top)" />
              <stop offset="100%" stopColor="var(--md-jar-rim-bottom)" />
            </linearGradient>
          </defs>

          {/* Subtle grounding shadow underneath the glass base */}
          <ellipse
            cx="120"
            cy="264"
            rx="66"
            ry="9"
            fill="var(--md-jar-shadow)"
          />

          {/* Back transparent glass body */}
          <path
            d="M72 62 H168 L178 82 C187 96 190 112 190 132 V230 C190 248 176 260 158 260 H82 C64 260 50 248 50 230 V132 C50 112 53 96 62 82 Z"
            fill="url(#glassBody)"
            stroke="var(--md-jar-stroke)"
            strokeWidth="2.2"
          />

          {/* Faint measurement tick marks */}
          <g stroke="var(--md-jar-tick)" strokeWidth="1.3" strokeLinecap="round">
            <line x1="176" y1="226" x2="184" y2="226" />
            <line x1="174" y1="201" x2="184" y2="201" />
            <line x1="176" y1="176" x2="184" y2="176" />
            <line x1="174" y1="151" x2="184" y2="151" />
          </g>

          {/* Animated seashells resting, tumbling & mixing inside the jar */}
          <g>
            {visibleSlots.map((slot, idx) => {
              const body = bodiesRef.current[idx];
              const initX = body ? body.x : slot.x;
              const initY = body ? body.y : slot.y;
              const initRot = body ? body.rotate : slot.rotate;
              return (
                <g
                  key={idx}
                  ref={(el) => {
                    shellGroupRefs.current[idx] = el;
                  }}
                  transform={`translate(${initX.toFixed(1)} ${initY.toFixed(1)}) rotate(${initRot.toFixed(1)}) scale(${slot.scale})`}
                >
                  <SeashellGlyph variant={slot.variant} />
                </g>
              );
            })}
          </g>

          {/* Front glass specular highlights & thick clear base */}
          <path
            d="M64 114 V226 C64 236 70 244 80 246"
            fill="none"
            stroke="var(--md-jar-highlight)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M174 118 V222"
            fill="none"
            stroke="var(--md-jar-highlight)"
            strokeOpacity="0.55"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M54 240 C60 254 72 259 84 259 H156 C168 259 180 254 186 240"
            fill="none"
            stroke="var(--md-jar-base-tint)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Simple open glass jar rim */}
          <rect
            x="66"
            y="44"
            width="108"
            height="18"
            rx="9"
            fill="url(#glassRim)"
            stroke="var(--md-jar-stroke)"
            strokeWidth="2"
          />
          <ellipse
            cx="120"
            cy="47"
            rx="46"
            ry="3.5"
            fill="var(--md-jar-shadow)"
          />
        </svg>
      </motion.div>

      {/* Unboxed tabular shell count readout */}
      <div className="mt-2 text-center">
        <div className="font-mono-tabular text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--md-on-surface)]">
          {shellCount} / 10
        </div>
        <div className="mt-1 flex items-center justify-center gap-2 text-xs text-[var(--md-on-surface-variant)] font-mono-tabular">
          <span>
            {shellCount} {shellCount === 1 ? 'seashell' : 'seashells'}
          </span>
          <span aria-hidden="true">·</span>
          <span>1 shell per yes</span>
        </div>
        {shellCount > 0 && (
          <p className="mt-1 text-[11px] text-[var(--md-on-surface-variant)]/80">
            {isLocked
              ? 'Jar locked'
              : 'Swirl finger in jar to mix, or tap to shake'}
          </p>
        )}
      </div>
    </div>
  );
};
