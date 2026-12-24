import { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, FileText, RotateCcw } from 'lucide-react';
import { cn } from '@certaloom/ui';

/**
 * The landing hero's product moment, played once:
 *   1. Loom threads weave in around the record (the CERTALOOM motif).
 *   2. A certificate file drops in and is read.
 *   3. The record's fields fill in, in the order the extractor finds them.
 *   4. The verified seal stamps on.
 * After that it is a still, tiltable record. Reduced motion shows the finished record at once.
 */

const CREDENTIAL_ID = 'AWS-SAA-C03-7F2K9QX1';

// Milestones in ms from start. Each step reveals one more part of the record.
const TIMELINE = [
  250, // 1 frame appears
  650, // 2 file drops in, reading starts
  1500, // 3 title
  1700, // 4 issuer
  1950, // 5 issued + expires
  2200, // 6 credential ID starts typing
  2900, // 7 original file row
  3250, // 8 seal stamps, status reads "checked"
];
const FINAL_STEP = TIMELINE.length;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function HeroRecord() {
  const reduced = usePrefersReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(reduced ? FINAL_STEP : 0);
  const [typed, setTyped] = useState(reduced ? CREDENTIAL_ID.length : 0);

  // Play the sequence once per run.
  useEffect(() => {
    if (reduced) {
      setStep(FINAL_STEP);
      setTyped(CREDENTIAL_ID.length);
      return;
    }
    setStep(0);
    setTyped(0);
    const timers = TIMELINE.map((at, i) => window.setTimeout(() => setStep(i + 1), at));
    return () => timers.forEach(window.clearTimeout);
  }, [run, reduced]);

  // Type the credential ID once step 6 is reached.
  useEffect(() => {
    if (step < 6 || typed >= CREDENTIAL_ID.length) return;
    const t = window.setTimeout(() => setTyped((n) => n + 1), 28);
    return () => window.clearTimeout(t);
  }, [step, typed]);

  const shown = (n: number) => step >= n;
  const status = step >= 8 ? 'Checked with issuer' : step >= 3 ? 'Details found' : 'Reading file';

  return (
    <figure className="relative mx-auto w-full max-w-md lg:mx-0">
      <div className="relative">
        <LoomThreads key={`loom-${run}`} animate={!reduced} />

        <TiltCard disabled={reduced}>
        <div
          className={cn(
            'frame-double relative rounded-[2px] bg-paper p-6 [transform-style:preserve-3d] transition-[opacity,transform] duration-500 ease-out sm:p-7',
            shown(1) ? 'scale-100 opacity-100' : 'scale-[0.97] opacity-0'
          )}
        >
          {/* A single pass of the reader over the page, while the file is read. */}
          {!reduced && step >= 2 && step < 3 && <span className="hero-scan" aria-hidden="true" />}

          <div className="flex items-start justify-between gap-4 [transform-style:preserve-3d]">
            <div
              className={cn(
                'flex min-w-0 items-center gap-3 transition-[opacity,transform] duration-500 ease-out',
                shown(2) ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'
              )}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-rule">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0" aria-hidden="true">
                <span className="block truncate text-[13px] font-medium">aws-saa-certificate.pdf</span>
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  {status}
                  {step < 3 && !reduced && <span className="hero-dots" />}
                </span>
              </span>
            </div>

            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400',
                reduced ? '' : shown(8) ? 'hero-stamp' : 'opacity-0'
              )}
              style={{ transform: 'translateZ(40px)' }}
            >
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified
            </span>
          </div>

          <div style={{ transform: 'translateZ(24px)' }}>
            <p className={cn('mt-6 font-serif text-[1.375rem] leading-snug', reveal(shown(3)))}>
              AWS Certified Solutions Architect – Associate
            </p>
            <p className={cn('mt-1 text-sm text-muted', reveal(shown(4)))}>Amazon Web Services</p>
          </div>

          <dl className="figures mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-5 text-sm">
            <div className={reveal(shown(5))}>
              <dt className="text-muted">Issued</dt>
              <dd className="mt-0.5 font-medium">14 Mar 2025</dd>
            </div>
            <div className={cn(reveal(shown(5)), 'delay-100')}>
              <dt className="text-muted">Expires</dt>
              <dd className="mt-0.5 font-medium">14 Mar 2028</dd>
            </div>
            <div className={cn('col-span-2', reveal(shown(6)))}>
              <dt className="text-muted">Credential ID</dt>
              <dd className="mt-0.5 font-mono text-[13px]">
                <span className="sr-only">{CREDENTIAL_ID}</span>
                <span aria-hidden="true">
                  {CREDENTIAL_ID.slice(0, typed)}
                  {step >= 6 && typed < CREDENTIAL_ID.length && <span className="hero-caret" />}
                </span>
              </dd>
            </div>
            <div className={cn('col-span-2', reveal(shown(7)))}>
              <dt className="text-muted">Original file</dt>
              <dd className="mt-0.5">aws-saa-certificate.pdf, 412 KB</dd>
            </div>
          </dl>
        </div>
        </TiltCard>
      </div>

      <figcaption className="relative mt-14 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted lg:justify-start">
        <span>An example record. Yours are visible only to you.</span>
        {!reduced && (
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            disabled={step < FINAL_STEP}
            className="inline-flex h-9 items-center gap-1.5 rounded px-2 font-medium text-ink/80 transition-colors hover:bg-wash hover:text-ink disabled:pointer-events-none disabled:opacity-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Replay
          </button>
        )}
      </figcaption>
    </figure>
  );
}

function reveal(on: boolean) {
  return cn('transition-[opacity,transform] duration-500 ease-out', on ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0');
}

/**
 * Follows a fine pointer with a slight 3D tilt and a soft light across the paper.
 * Off for touch screens and reduced motion. Writes styles directly to avoid re-rendering per frame.
 */
function TiltCard({ children, disabled }: { children: React.ReactNode; disabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(!disabled && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }, [disabled]);

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!enabled || !el) return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width; // 0..1
      const y = (e.clientY - rect.top) / rect.height;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el.style.transition = 'transform 120ms ease-out';
        el.style.transform = `perspective(1000px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 11}deg)`;
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
        el.style.setProperty('--glint', '1');
      });
    },
    [enabled]
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (frame.current) cancelAnimationFrame(frame.current);
    el.style.transition = 'transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1)';
    el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    el.style.setProperty('--glint', '0');
  }, []);

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="hero-tilt relative"
      style={{ transformStyle: 'preserve-3d', willChange: enabled ? 'transform' : undefined }}
    >
      {children}
      {enabled && <span className="hero-glint" aria-hidden="true" />}
    </div>
  );
}

/**
 * The loom, in the margin around the record: straight warp threads run top to bottom and
 * wavy weft threads run across, passing alternately over and under them, so it reads as
 * woven cloth rather than a grid. The record covers the middle, as if it were woven in.
 */
function LoomThreads({ animate }: { animate: boolean }) {
  const W = 540;
  const H = 520;
  const warp = [12, 30, 90, 150, 210, 270, 330, 390, 450, 510, 528];
  const weft = [14, 32, H - 32, H - 14];
  const amp = 3.2; // how far the weft rises and falls between warps
  const gap = 4.5; // where a weft passes under a warp

  const weftPaths = weft.map((y, row) => {
    const xs = [-20, ...warp, W + 20];
    let d = '';
    let pen = false;
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i];
      const x1 = xs[i + 1];
      const isWarp = i > 0;
      const under = isWarp && (i + row) % 2 === 0;
      // Over a warp the thread sits high, under it sits low.
      const yAt = (k: number) => y + ((k + row) % 2 === 0 ? amp : -amp);
      const startX = under ? x0 + gap : x0;
      if (!pen || under) {
        d += `M${startX} ${yAt(i)} `;
        pen = true;
      }
      const nextUnder = i + 1 < xs.length - 1 && (i + 1 + row) % 2 === 0;
      const endX = nextUnder ? x1 - gap : x1;
      d += `Q${(x0 + x1) / 2} ${y} ${endX} ${yAt(i + 1)} `;
    }
    return d.trim();
  });

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn(
        'hero-loom pointer-events-none absolute -inset-12 h-[calc(100%+6rem)] w-[calc(100%+6rem)] text-ink',
        animate && 'is-weaving'
      )}
    >
      <g stroke="currentColor" strokeWidth="1" fill="none">
        {warp.map((x, i) => (
          <path
            key={`w${x}`}
            d={`M${x} 0 V${H}`}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            style={{ animationDelay: `${i * 45}ms` }}
          />
        ))}
        {weftPaths.map((d, i) => (
          <path
            key={`f${i}`}
            d={d}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            style={{ animationDelay: `${500 + i * 120}ms` }}
          />
        ))}
      </g>
    </svg>
  );
}
