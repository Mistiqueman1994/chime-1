// Platform-aware text-to-speech.
// - On Android (Capacitor), Chromium WebView does not implement the Web
//   Speech API, so we use the native @capacitor-community/text-to-speech
//   plugin when it's present.
// - On desktop (Electron) and in a regular browser, the standard
//   SpeechSynthesis API works fine.
window.AppTTS = (function () {
  let cachedVoices = [];

  function refreshVoices() {
    cachedVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = refreshVoices;
    refreshVoices();
  }

  function pickFemaleVoice() {
    if (!cachedVoices.length) refreshVoices();
    if (!cachedVoices.length) return null;
    const nameHints = /female|zira|samantha|victoria|karen|tessa|moira|susan|fiona|allison|ava|serena|salli|joanna|kate|hazel|emma/i;
    const qualityHints = /natural|neural|enhanced|premium|wavenet|studio/i;
    const englishFemale = cachedVoices.filter(v => nameHints.test(v.name) && v.lang && v.lang.startsWith('en'));
    let candidate = englishFemale.find(v => qualityHints.test(v.name));
    if (candidate) return candidate;
    if (englishFemale.length) return englishFemale[0];
    candidate = cachedVoices.find(v => nameHints.test(v.name));
    if (candidate) return candidate;
    candidate = cachedVoices.find(v => v.lang && v.lang.startsWith('en') && qualityHints.test(v.name));
    if (candidate) return candidate;
    candidate = cachedVoices.find(v => v.lang && v.lang.startsWith('en'));
    return candidate || cachedVoices[0];
  }

  function nativePlugin() {
    return window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
      ? (window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech)
      : null;
  }

  function isNativeAvailable() {
    return !!nativePlugin();
  }

  async function speak(text, onStart, onEnd) {
    const plugin = nativePlugin();
    if (plugin) {
      try {
        if (onStart) onStart();
        await plugin.speak({ text, lang: 'en-US', rate: 1.0, pitch: 1.05, volume: 1.0, category: 'ambient' });
        if (onEnd) onEnd();
        return;
      } catch (e) {
        console.error('Native TTS failed, falling back to speechSynthesis', e);
      }
    }

    if (!('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.pitch = 1.0;
    const v = pickFemaleVoice();
    if (v) u.voice = v;
    if (onStart) onStart();
    u.onend = () => onEnd && onEnd();
    u.onerror = () => onEnd && onEnd();
    window.speechSynthesis.speak(u);
  }

  return { speak, isNativeAvailable };
})();
