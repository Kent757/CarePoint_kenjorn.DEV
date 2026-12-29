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

  function getAudioContext() {
    if (!AudioContextClass) return null;
    if (!audioContext || audioContext.state === "closed") {
      audioContext = new AudioContextClass();
    }
    return audioContext;
  }

  function unlock() {
    const context = getAudioContext();
    if (context?.state === "suspended") {
      context.resume().catch(() => {});
    }
  }

  function play() {
    if (!isEnabled()) return;

    const context = getAudioContext();
    if (!context) return;

    const playTones = () => {
      if (context.state !== "running") return;
      const start = context.currentTime + 0.02;
      [
        { frequency: 880, offset: 0, duration: 0.15 },
        { frequency: 1174.66, offset: 0.12, duration: 0.2 }
      ].forEach(({ frequency, offset, duration }) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const toneStart = start + offset;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, toneStart);
        gain.gain.setValueAtTime(0.0001, toneStart);
        gain.gain.exponentialRampToValueAtTime(0.2, toneStart + 0.015);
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

  window.CarePointNotificationSound = { isEnabled, play, unlock };
  document.addEventListener("pointerdown", unlock, { capture: true, once: true });
  document.addEventListener("keydown", unlock, { capture: true, once: true });
})();
