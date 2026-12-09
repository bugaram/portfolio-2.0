import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Shared Framer Motion interaction for portfolio cards and contact links. */
export function MotionCard({ children, className, href }: { children: ReactNode; className: string; href?: string }) {
  const reduce = useReducedMotion();
  return <motion.a className={className} href={href} target="_blank" rel="noreferrer"
    whileHover={reduce ? undefined : { y: -4 }} whileTap={reduce ? undefined : { scale: 0.99 }}
    transition={{ type: 'spring', stiffness: 380, damping: 28 }}>{children}</motion.a>;
}
