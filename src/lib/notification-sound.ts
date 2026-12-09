// A small chime made in the browser, so no sound file is needed.
// Browsers only allow sound after the person has clicked something on the page,
// so prepareSound() must be called from a click handler before the first chime.

let audioContext: AudioContext | null = null;

// Call this from a button click. Returns false if sound is not available.
export function prepareSound(): boolean {
  try {
    if (!audioContext) {
      audioContext = new AudioContext();
    }
    void audioContext.resume();
    return true;
  } catch {
    return false;
  }
}

function playTone(
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  // Fade in quickly and fade out, so there is no harsh click.
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.35, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
}

// A two-note chime, played twice so it is hard to miss in a busy canteen.
export function playNewOrderSound(): void {
  if (!audioContext) return;

  void audioContext.resume();
  const start = audioContext.currentTime + 0.05;
  const notes = [880, 1175, 880, 1175]; // A5, D6, A5, D6

  notes.forEach((frequency, index) => {
    playTone(audioContext as AudioContext, frequency, start + index * 0.28, 0.4);
  });
}