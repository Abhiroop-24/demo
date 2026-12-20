import { useSyncExternalStore } from "react";
import { gsap } from "@/lib/motion";

// One soundtrack for the whole film. It only ever starts from the gate's YES.
let el: HTMLAudioElement | null = null;
let soundOn = true;
let started = false;
const listeners = new Set<() => void>();
const fade = { v: 0 };

function fadeTo(target: number, done?: () => void) {
  const audio = el;
  if (!audio) return;
  fade.v = audio.volume;
  gsap.to(fade, {
    v: target,
    duration: 0.6,
    ease: "power1.inOut",
    overwrite: true,
    onUpdate: () => {
      audio.volume = Math.min(1, Math.max(0, fade.v));
    },
    ...(done ? { onComplete: done } : {}),
  });
}

export function registerAudio(audio: HTMLAudioElement | null) {
  el = audio;
}

export function startAudio() {
  const audio = el;
  if (!audio || started) return;
  started = true;
  try {
    audio.volume = 0;
    audio.muted = !soundOn;
    // A missing file or a blocked play must never surface.
    audio.play().catch(() => {});
    if (soundOn) fadeTo(1);
  } catch {
    /* silent */
  }
}

export function toggleSound() {
  soundOn = !soundOn;
  listeners.forEach((l) => l());
  const audio = el;
  if (!audio) return;
  if (soundOn) {
    audio.muted = false;
    fadeTo(1);
  } else {
    fadeTo(0, () => {
      audio.muted = true;
    });
  }
}

/** For one-off sound effects that must respect the SOUND toggle. */
export const isSoundOn = () => soundOn;

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useSoundOn() {
  return useSyncExternalStore(
    subscribe,
    () => soundOn,
    () => true,
  );
}
