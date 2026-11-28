export function isSpeechSupported(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance === 'function'
    );
  } catch {
    return false;
  }
}

export function speakEnglishWord(text: string): boolean {
  try {
    if (!isSpeechSupported()) {
      return false;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.88;
    utterance.pitch = 1.0;

    const voices = synth.getVoices();
    const englishVoice = voices.find(
      (voice) =>
        voice.lang.toLowerCase().startsWith('en-us') ||
        voice.lang.toLowerCase().startsWith('en')
    );
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
