"use client";

/**
 * Sound System for AUTOCORP
 * Industrial, mechanical sounds for the "Westworld" feel
 */

// Sound configuration - using Web Audio API for generated sounds
const audioContext = typeof window !== "undefined" ? new (window.AudioContext || (window as any).webkitAudioContext)() : null;

type SoundType = "click" | "success" | "error" | "notification" | "deploy" | "keyboard";

const soundConfig: Record<SoundType, { freq: number; duration: number; type: OscillatorType; gain: number }> = {
    click: { freq: 800, duration: 0.05, type: "square", gain: 0.1 },
    success: { freq: 523.25, duration: 0.15, type: "sine", gain: 0.15 },
    error: { freq: 200, duration: 0.2, type: "sawtooth", gain: 0.1 },
    notification: { freq: 440, duration: 0.1, type: "sine", gain: 0.12 },
    deploy: { freq: 300, duration: 0.3, type: "triangle", gain: 0.15 },
    keyboard: { freq: 600, duration: 0.05, type: "square", gain: 0.05 },
};

export function playSound(type: SoundType) {
    if (!audioContext) return;

    const config = soundConfig[type];
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = config.freq;
    oscillator.type = config.type;
    gainNode.gain.value = config.gain;

    // Fade out effect
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + config.duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + config.duration);
}

// Success sound with chord
export function playSuccessChord() {
    if (!audioContext) return;

    const frequencies = [523.25, 659.25, 783.99]; // C, E, G
    frequencies.forEach((freq, i) => {
        setTimeout(() => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = freq;
            oscillator.type = "sine";
            gainNode.gain.value = 0.1;
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        }, i * 50);
    });
}

// Typing sound for terminal
export function playTypingSound() {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 600 + Math.random() * 200;
    oscillator.type = "square";
    gainNode.gain.value = 0.02;
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.02);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.02);
}
