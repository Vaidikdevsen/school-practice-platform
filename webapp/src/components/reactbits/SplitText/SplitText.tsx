'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { gsap } from 'gsap';
import { shouldSkipMotion } from '@/lib/lite';

export type SplitTextEffect = 'rise' | 'fade' | 'blur' | 'flip' | 'pop' | 'skew' | 'wave';

export interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
  ease?: string | ((t: number) => number);
  splitType?: 'chars' | 'words' | 'lines' | 'words, chars';
  from?: gsap.TweenVars;
  to?: gsap.TweenVars;
  threshold?: number;
  rootMargin?: string;
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
  textAlign?: CSSProperties['textAlign'];
  staggerFrom?: 'start' | 'center' | 'end' | 'edges' | 'random';
  mask?: boolean;
  effect?: SplitTextEffect;
  trigger?: 'view' | 'load' | 'hover' | 'click';
  loop?: boolean;
  loopDelay?: number;
  hoverEffect?: 'none' | 'lift' | 'wave';
  color?: string;
  accentColor?: string;
  onLetterAnimationComplete?: () => void;
}

type Look = { from: gsap.TweenVars; to: gsap.TweenVars; ease: string | ((t: number) => number) };

const DEFAULT_FROM = { opacity: 0, y: 40 };
const DEFAULT_TO = { opacity: 1, y: 0 };

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const fontsAreLoaded = (): boolean =>
  typeof document !== 'undefined' && (!document.fonts || document.fonts.status === 'loaded');

const waveEase = (t: number) => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);

const getEffect = (effect: SplitTextEffect, em: number): Look => {
  switch (effect) {
    case 'fade':
      return { from: { opacity: 0 }, to: { opacity: 1 }, ease: 'power2.inOut' };
    case 'blur':
      return {
        from: { opacity: 0, filter: `blur(${Math.round(em * 1.4) / 10}px)` },
        to: { opacity: 1, filter: 'blur(0px)' },
        ease: 'power2.out'
      };
    case 'flip': {
      const setup = { transformPerspective: em * 6, transformOrigin: '50% 100%' };
      return {
        from: { ...setup, opacity: 0, rotationX: -90 },
        to: { ...setup, opacity: 1, rotationX: 0 },
        ease: 'power3.out'
      };
    }
    case 'pop':
      return { from: { opacity: 0, scale: 0 }, to: { opacity: 1, scale: 1 }, ease: 'back.out(1.6)' };
    case 'skew':
      return {
        from: { transformOrigin: '50% 100%', opacity: 0, x: -em * 0.4, skewX: -24 },
        to: { transformOrigin: '50% 100%', opacity: 1, x: 0, skewX: 0 },
        ease: 'expo.out'
      };
    case 'wave':
      return { from: { opacity: 0, y: em * 0.45 }, to: { opacity: 1, y: 0 }, ease: waveEase };
    default:
      return { from: { ...DEFAULT_FROM }, to: { ...DEFAULT_TO }, ease: 'power3.out' };
  }
};

const SplitText = ({
  text,
  className = '',
  delay = 50,
  duration = 1.25,
  ease,
  splitType = 'chars',
  from,
  to,
  threshold = 0.1,
  rootMargin = '-100px',
  textAlign = 'center',
  tag = 'p',
  staggerFrom = 'start',
  mask = false,
  effect = 'rise',
  trigger = 'view',
  loop = false,
  loopDelay = 1.5,
  hoverEffect = 'none',
  color,
  accentColor,
  onLetterAnimationComplete
}: SplitTextProps) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const completedTextRef = useRef<string | null>(null);
  const onCompleteRef = useRef(onLetterAnimationComplete);
  const [fontsLoaded, setFontsLoaded] = useState(fontsAreLoaded);

  useIsoLayoutEffect(() => {
    onCompleteRef.current = onLetterAnimationComplete;
  });

  useEffect(() => {
    if (fontsLoaded || shouldSkipMotion()) return undefined;
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) setFontsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [fontsLoaded]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !text) return undefined;

    const finish = () => {
      if (completedTextRef.current === text) return;
      completedTextRef.current = text;
      onCompleteRef.current?.();
    };

    if (shouldSkipMotion()) {
      finish();
      return undefined;
    }

    if (!fontsLoaded) return undefined;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('gsap/SplitText')
    ]).then(([{ gsap }, { ScrollTrigger }, { SplitText: GSAPSplitText }]) => {
      if (cancelled || !ref.current || shouldSkipMotion()) {
        finish();
        return;
      }

      gsap.registerPlugin(ScrollTrigger, GSAPSplitText);
      const targetEl = ref.current;

      const startPct = (1 - threshold) * 100;
      const marginMatch = /^(-?\d+(?:\.\d+)?)(px|em|rem|%)?$/.exec(rootMargin);
      const marginValue = marginMatch ? parseFloat(marginMatch[1]) : 0;
      const marginUnit = marginMatch ? marginMatch[2] || 'px' : 'px';
      const sign =
        marginValue === 0
          ? ''
          : marginValue < 0
            ? `-=${Math.abs(marginValue)}${marginUnit}`
            : `+=${marginValue}${marginUnit}`;
      const start = `top ${startPct}%${sign}`;
      const unit: 'chars' | 'words' | 'lines' = splitType.includes('chars')
        ? 'chars'
        : splitType.includes('words')
          ? 'words'
          : 'lines';

      const em = parseFloat(getComputedStyle(targetEl).fontSize) || 16;
      const custom = from !== undefined || to !== undefined;
      const look = getEffect(effect, em);
      const fromVars: gsap.TweenVars = custom ? { ...(from || DEFAULT_FROM) } : look.from;
      const toVars: gsap.TweenVars = custom ? { ...(to || DEFAULT_TO) } : look.to;
      const easing = ease || (custom ? 'power3.out' : look.ease);
      const settle = custom ? 'willChange' : 'transform,filter,willChange';

      const order = gsap.utils.distribute({ each: delay / 1000, from: staggerFrom });
      let intro: gsap.core.Timeline | null = null;

      const splitInstance = new GSAPSplitText(targetEl, {
        type: splitType,
        smartWrap: true,
        autoSplit: splitType === 'lines',
        mask: mask ? unit : undefined,
        linesClass: 'split-line',
        wordsClass: 'split-word',
        charsClass: 'split-char',
        reduceWhiteSpace: false,
        onSplit: (self: InstanceType<typeof GSAPSplitText>) => {
          const pieces = [self[unit], self.chars, self.words, self.lines].find(list => list.length) || [];
          const tl = gsap.timeline({
            scrollTrigger:
              trigger === 'load'
                ? undefined
                : { trigger: targetEl, start, once: true, fastScrollEnd: true, anticipatePin: 0.4 },
            onComplete: () => {
              intro = null;
              finish();
            }
          });
          tl.fromTo(
            pieces,
            { ...fromVars, willChange: 'transform, opacity' },
            { ...toVars, duration, ease: easing, stagger: order },
            0
          );
          if (accentColor) {
            tl.fromTo(
              pieces,
              { color: accentColor },
              {
                color: getComputedStyle(targetEl).color,
                duration: duration * 0.7,
                ease: 'power1.inOut',
                stagger: order
              },
              duration * 0.3
            );
          }
          tl.set(pieces, { clearProps: accentColor ? `${settle},color` : settle });
          intro = tl;
          return tl;
        }
      });

      cleanup = () => {
        intro?.kill();
        ScrollTrigger.getAll().forEach(st => {
          if (st.trigger === targetEl) st.kill();
        });
        splitInstance.revert();
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [
    text,
    delay,
    duration,
    ease,
    splitType,
    from,
    to,
    threshold,
    rootMargin,
    staggerFrom,
    mask,
    effect,
    trigger,
    loop,
    loopDelay,
    accentColor,
    fontsLoaded
  ]);

  const Tag = tag || 'p';
  const clip =
    hoverEffect === 'none' && (from !== undefined || to !== undefined || effect === 'rise' || effect === 'fade');

  return (
    <Tag
      key={text}
      ref={ref}
      className={`split-parent ${className}`}
      style={{
        textAlign,
        overflow: clip ? 'hidden' : 'visible',
        display: 'inline-block',
        whiteSpace: 'normal',
        wordWrap: 'break-word',
        color,
        cursor: trigger === 'click' ? 'pointer' : undefined
      }}
    >
      {text}
    </Tag>
  );
};

export default SplitText;
