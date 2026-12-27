import { useEffect, useRef, useState } from "react";
import { commentaryLine } from "./commentary.js";

const VOICE_LANG = { en: "en-IN", hi: "hi-IN", hinglish: "en-IN" }; // Hinglish is Roman script, so an Indian-English voice reads it
export const speechSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

// Say one line right now (used as the confirmation when Listen mode is switched on)
export function speakOnce(text, lang) {
  if (!speechSupported()) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = VOICE_LANG[lang] || "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// True when the device has a voice for the language (Hindi voices are missing on some devices)
export function useHasVoice(langPrefix) {
  const [has, setHas] = useState(true);
  useEffect(() => {
    if (!speechSupported()) return undefined;
    const check = () => {
      const voices = window.speechSynthesis.getVoices();
      setHas(
        voices.length === 0 ||
          voices.some((v) => v.lang.toLowerCase().startsWith(langPrefix)),
      );
    };
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [langPrefix]);
  return has;
}

// Listen mode: the browser's own text-to-speech reads each new ball aloud
export function useSpeaker({ enabled, lang, getBall }) {
  const timers = useRef([]);

  function say(ball) {
    if (!enabled || !speechSupported()) return;
    // The English AI line arrives a moment after the ball, so wait a little for it
    const wait = lang === "en" && !ball.commentary ? 2500 : 0;
    const timer = setTimeout(() => {
      const synth = window.speechSynthesis;
      if (synth.pending) synth.cancel(); // falling behind: drop the backlog and say the newest line
      const utterance = new SpeechSynthesisUtterance(
        commentaryLine(getBall(ball.seq) || ball, lang),
      );
      utterance.lang = VOICE_LANG[lang] || "en-IN";
      synth.speak(utterance);
    }, wait);
    timers.current.push(timer);
  }

  useEffect(() => {
    if (!enabled && speechSupported()) window.speechSynthesis.cancel();
  }, [enabled]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (speechSupported()) window.speechSynthesis.cancel();
    },
    [],
  );
  return { say };
}
