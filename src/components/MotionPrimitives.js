'use client';

import { motion, useReducedMotion } from 'framer-motion';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export function FadeUp({
  children,
  delay = 0,
  duration = 0.45,
  y = 16,
  inView = false,
  className = '',
  ...rest
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    );
  }

  const transition = { duration, delay, ease: EASE_OUT_EXPO };

  if (inView) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={transition}
        style={{ willChange: 'transform, opacity' }}
        className={className}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition}
      style={{ willChange: 'transform, opacity' }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  stagger = 0.08,
  delayChildren = 0.04,
  inView = false,
  className = '',
  ...rest
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    );
  }

  const variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };

  if (inView) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.05 }}
        className={className}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, y = 14, className = '', ...rest }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, ease: EASE_OUT_EXPO },
        },
      }}
      style={{ willChange: 'transform, opacity' }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function FloatingDrone({
  children,
  amplitude = 5,
  duration = 4.2,
  className = '',
  ...rest
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      animate={{ y: [-amplitude, amplitude, -amplitude] }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{ willChange: 'transform' }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function ScanOverlay({ active = true, label = '' }) {
  const prefersReduced = useReducedMotion();

  if (!active) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-emerald-950/25"
    >
      {/* Corner Target Reticles */}
      <span className="absolute top-2.5 left-2.5 h-5 w-5 border-t-2 border-l-2 border-emerald-400 rounded-tl-sm" />
      <span className="absolute top-2.5 right-2.5 h-5 w-5 border-t-2 border-r-2 border-emerald-400 rounded-tr-sm" />
      <span className="absolute bottom-2.5 left-2.5 h-5 w-5 border-b-2 border-l-2 border-emerald-400 rounded-bl-sm" />
      <span className="absolute bottom-2.5 right-2.5 h-5 w-5 border-b-2 border-r-2 border-emerald-400 rounded-br-sm" />

      {/* GPU-Accelerated Vertical Emerald Laser Sweep */}
      {!prefersReduced && (
        <motion.div
          initial={{ y: '-100%' }}
          animate={{ y: ['-100%', '0%', '-100%'] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ willChange: 'transform' }}
          className="absolute inset-0"
        >
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-emerald-400/35 via-emerald-400/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-emerald-400 shadow-[0_0_16px_4px_rgba(52,211,153,0.85)]" />
        </motion.div>
      )}

      {label && (
        <div className="absolute bottom-3 inset-x-0 flex justify-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-emerald-400/60 text-emerald-300 font-mono text-xs tracking-wide shadow-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{label}</span>
          </span>
        </div>
      )}
    </motion.div>
  );
}
