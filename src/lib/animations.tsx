"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ReactNode } from "react";

// Page transition wrapper
export function PageTransition({ children }: { children: ReactNode }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
        >
            {children}
        </motion.div>
    );
}

// Staggered list animation
export function StaggeredList({
    children,
    delay = 0.05
}: {
    children: ReactNode[];
    delay?: number
}) {
    return (
        <>
            {children.map((child, index) => (
                <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * delay }}
                >
                    {child}
                </motion.div>
            ))}
        </>
    );
}

// Glow pulse effect for active elements
export function GlowPulse({
    children,
    color = "rgba(234, 88, 12, 0.5)",
    active = true
}: {
    children: ReactNode;
    color?: string;
    active?: boolean;
}) {
    return (
        <motion.div
            animate={active ? {
                boxShadow: [
                    `0 0 0px ${color}`,
                    `0 0 20px ${color}`,
                    `0 0 0px ${color}`,
                ],
            } : {}}
            transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
            }}
        >
            {children}
        </motion.div>
    );
}

// Scan line effect overlay
export function ScanLines() {
    return (
        <div
            className="fixed inset-0 pointer-events-none z-50 opacity-[0.02]"
            style={{
                backgroundImage: `repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 0, 0, 0.3) 2px,
          rgba(0, 0, 0, 0.3) 4px
        )`,
            }}
        />
    );
}

// Typing cursor animation
export function TypingCursor() {
    return (
        <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="inline-block w-2 h-4 bg-primary ml-1"
        />
    );
}

// Industrial loading spinner
export function IndustrialSpinner({ size = 24 }: { size?: number }) {
    return (
        <motion.div
            className="border-2 border-zinc-700 border-t-primary rounded-sm"
            style={{ width: size, height: size }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
    );
}

// Fade in up animation preset
export const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
};

// Scale in animation preset
export const scaleIn = {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
};

// Slide in from left preset
export const slideInLeft = {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 20 },
};
