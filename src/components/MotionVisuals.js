'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';

const SMOOTH_EASE = [0.25, 0.1, 0.25, 1];

export function FadeIn({
  children,
  delay = 0,
  duration = 0.7,
  x = 0,
  y = 30,
  className = '',
  as = 'div',
  ...rest
}) {
  const prefersReduced = useReducedMotion();
  const MotionTag = motion[as] || motion.div;

  if (prefersReduced) {
    const PlainTag = as;
    return (
      <PlainTag className={className} {...rest}>
        {children}
      </PlainTag>
    );
  }

  return (
    <MotionTag
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '50px', amount: 0 }}
      transition={{ duration, delay, ease: SMOOTH_EASE }}
      style={{ willChange: 'transform, opacity' }}
      className={className}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}

export function Magnet({
  children,
  padding = 150,
  strength = 3,
  activeTransition = 'transform 0.3s ease-out',
  inactiveTransition = 'transform 0.6s ease-in-out',
  className = '',
  disabled = false,
}) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  const [isActive, setIsActive] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (disabled || prefersReduced) return;
    if (typeof window === 'undefined') return;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    function handleMouseMove(e) {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = Math.abs(e.clientX - centerX);
      const distY = Math.abs(e.clientY - centerY);

      if (distX < rect.width / 2 + padding && distY < rect.height / 2 + padding) {
        setIsActive(true);
        const offsetX = (e.clientX - centerX) / strength;
        const offsetY = (e.clientY - centerY) / strength;
        setPosition({ x: offsetX, y: offsetY });
      } else {
        setIsActive(false);
        setPosition({ x: 0, y: 0 });
      }
    }

    function handleMouseLeave() {
      setIsActive(false);
      setPosition({ x: 0, y: 0 });
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [padding, strength, disabled, prefersReduced]);

  return (
    <div ref={ref} className={className}>
      <div
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          transition: isActive ? activeTransition : inactiveTransition,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ScrollToken({ token, progress, range, trailingSpace = false }) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <span className="relative inline-block">
      <span className="opacity-20">{token}</span>
      <motion.span style={{ opacity }} className="absolute inset-0">
        {token}
      </motion.span>
      {trailingSpace ? '\u00A0' : null}
    </span>
  );
}

/**
 * Scroll-driven opacity reveal:
 * - Character-by-character in LTR English
 * - Word-by-word in RTL Urdu so Nastaliq cursive ligatures never break
 */
export function AnimatedText({ text, isUrdu = false, className = '' }) {
  const containerRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.2'],
  });

  if (prefersReduced) {
    return (
      <p dir={isUrdu ? 'rtl' : 'ltr'} className={className}>
        {text}
      </p>
    );
  }

  if (isUrdu) {
    const words = text.split(' ');
    const total = Math.max(1, words.length);
    return (
      <p ref={containerRef} dir="rtl" className={className}>
        {words.map((word, idx) => {
          const start = idx / total;
          const end = (idx + 1) / total;
          return (
            <ScrollToken
              key={`${word}-${idx}`}
              token={word}
              progress={scrollYProgress}
              range={[start, end]}
              trailingSpace={idx < words.length - 1}
            />
          );
        })}
      </p>
    );
  }

  const words = text.split(' ');
  const totalChars = Math.max(1, text.length);
  let cursor = 0;

  return (
    <p ref={containerRef} dir="ltr" className={className}>
      {words.map((word, wIdx) => {
        const chars = word.split('');
        const wordEl = (
          <span key={`w-${wIdx}`} className="inline-block whitespace-nowrap">
            {chars.map((char, cIdx) => {
              const charIndex = cursor++;
              const start = charIndex / totalChars;
              const end = (charIndex + 1) / totalChars;
              return (
                <ScrollToken
                  key={`c-${wIdx}-${cIdx}`}
                  token={char}
                  progress={scrollYProgress}
                  range={[start, end]}
                />
              );
            })}
          </span>
        );
        cursor++; // account for space
        return (
          <span key={`wrap-${wIdx}`}>
            {wordEl}
            {wIdx < words.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </p>
  );
}

export function ActionPillButton({ href, children, className = '' }) {
  return (
    <Link
      href={href}
      style={{
        background:
          'linear-gradient(123deg, #0F172A 7%, #1B5E20 42%, #15803D 75%, #2E7D32 100%)',
        boxShadow:
          '0px 4px 16px rgba(27, 94, 32, 0.45), 4px 4px 12px rgba(74, 222, 128, 0.25) inset',
        outline: '2px solid rgba(255, 255, 255, 0.85)',
        outlineOffset: '-3px',
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-full text-white font-medium uppercase tracking-widest px-7 py-3 sm:px-9 sm:py-3.5 md:px-10 md:py-4 text-xs sm:text-sm md:text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] ${className}`}
    >
      {children}
    </Link>
  );
}

export function OutlinePillButton({ href, children, className = '' }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#D7E2EA] text-[#D7E2EA] font-medium uppercase tracking-widest px-6 py-2.5 sm:px-8 sm:py-3 text-xs sm:text-sm transition-colors duration-200 hover:bg-[#D7E2EA]/10 ${className}`}
    >
      {children}
    </Link>
  );
}
