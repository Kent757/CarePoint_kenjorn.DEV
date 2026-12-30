"use strict";

(() => {
  const preferenceKey = "carepoint_notif_sound";
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;

  function isEnabled() {
    try {
      return localStorage.getItem(preferenceKey) !== "false";
    } catch (error) {
      return true;
    }
  }

  function setEnabled(enabled) {
    const nextValue = Boolean(enabled);
    try {
      localStorage.setItem(preferenceKey, String(nextValue));
    } catch (error) {
      // ignore storage errors
    }
    return nextValue;
  }

  function getAudioContext() {
    if (!AudioContextClass) return null;
    if (!audioContext || audioContext.state === "closed") {
      audioContext = new AudioContextClass();
    }
    return audioContext;
  }

  function unlock() {
    const context = getAudioContext();
    if (context && context.state === "suspended") {
      context.resume().catch(() => {});
    }
  }

  function play(variant = "default") {
    if (!isEnabled()) return;

    const context = getAudioContext();
    if (!context) return;

    const notes = variant === "turn"
      ? [
          { frequency: 783.99, offset: 0, duration: 0.14 },
          { frequency: 987.77, offset: 0.12, duration: 0.14 },
          { frequency: 1318.51, offset: 0.24, duration: 0.26 }
        ]
      : [
          { frequency: 880, offset: 0, duration: 0.15 },
          { frequency: 1174.66, offset: 0.12, duration: 0.22 }
        ];

    const playTones = () => {
      if (context.state !== "running") return;
      const start = context.currentTime + 0.02;
      notes.forEach(({ frequency, offset, duration }) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const toneStart = start + offset;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, toneStart);
        gain.gain.setValueAtTime(0.0001, toneStart);
        gain.gain.exponentialRampToValueAtTime(0.22, toneStart + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, toneStart + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(toneStart);
        oscillator.stop(toneStart + duration + 0.01);
      });
    };

    if (context.state === "running") {
      playTones();
      return;
    }

    context.resume().then(playTones).catch(() => {});
  }

  window.CarePointNotificationSound = { isEnabled, setEnabled, play, unlock };
  ["pointerdown", "touchstart", "keydown"].forEach((eventName) => {
    document.addEventListener(eventName, unlock, { capture: true, passive: true });
  });
})();
