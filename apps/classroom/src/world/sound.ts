/**
 * Audio suave sintetizado localmente mediante Web Audio API.
 * Sin archivos externos ni peticiones de red; totalmente silenciable.
 */
class LocalShopAudio {
  private ctx: AudioContext | null = null;
  private muted =
    typeof localStorage !== "undefined" && localStorage.getItem("ug-sound-muted") === "yes";
  private radioTimer: number | null = null;
  private radioStep = 0;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem("ug-sound-muted", muted ? "yes" : "no");
    } catch {}
    if (muted) this.stopRadio();
  }

  isRadioPlaying(): boolean {
    return this.radioTimer !== null && !this.muted;
  }

  private context(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, durationMs = 110, gainPeak = 0.03, type: OscillatorType = "sine") {
    const ctx = this.context();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  playInteract() {
    this.playTone(523.25, 95, 0.025, "sine");
    setTimeout(() => this.playTone(659.25, 130, 0.02, "sine"), 55);
  }

  playDialogueAdvance() {
    this.playTone(440, 75, 0.018, "triangle");
  }

  playDoor() {
    this.playTone(329.63, 70, 0.02, "triangle");
    setTimeout(() => this.playTone(392.0, 95, 0.018, "sine"), 50);
  }

  playPaperPin() {
    this.playTone(698.46, 65, 0.018, "sine");
  }

  playMissionLaunch() {
    this.playTone(523.25, 90, 0.024, "sine");
    setTimeout(() => this.playTone(659.25, 90, 0.024, "sine"), 70);
    setTimeout(() => this.playTone(783.99, 140, 0.022, "sine"), 140);
  }

  playSuccess() {
    this.playTone(587.33, 85, 0.022, "sine");
    setTimeout(() => this.playTone(880, 145, 0.024, "sine"), 75);
  }

  playLevelComplete() {
    this.playTone(523.25, 90, 0.024, "sine");
    setTimeout(() => this.playTone(659.25, 95, 0.024, "sine"), 75);
    setTimeout(() => this.playTone(783.99, 105, 0.024, "sine"), 150);
    setTimeout(() => this.playTone(1046.5, 220, 0.026, "sine"), 230);
  }

  playCuriosity() {
    this.playTone(783.99, 75, 0.02, "triangle");
    setTimeout(() => this.playTone(1046.5, 110, 0.022, "sine"), 65);
    setTimeout(() => this.playTone(1318.5, 160, 0.02, "sine"), 135);
  }

  playRequest() {
    this.playTone(392.0, 50, 0.012, "triangle");
  }

  playError() {
    this.playTone(220, 95, 0.022, "triangle");
    setTimeout(() => this.playTone(174.61, 130, 0.02, "triangle"), 85);
  }

  /** Hilo musical cálido opcional para la radio del almacén, 100% sintético. */
  toggleRadio(): boolean {
    if (this.muted) {
      this.stopRadio();
      return false;
    }
    if (this.radioTimer !== null) {
      this.stopRadio();
      return false;
    }
    const chords = [
      [261.63, 329.63, 392.0], // C mayor cálido
      [220.0, 261.63, 329.63], // Am suave
      [174.61, 261.63, 349.23], // F tranquilo
      [196.0, 246.94, 293.66], // G reposado
    ];
    const playBar = () => {
      if (this.muted || this.radioTimer === null) return;
      const triad = chords[this.radioStep % chords.length];
      this.radioStep += 1;
      triad.forEach((freq, idx) => {
        setTimeout(() => {
          this.playTone(freq, 620, 0.0085, "sine");
        }, idx * 140);
      });
    };
    this.radioStep = 0;
    this.radioTimer = window.setInterval(playBar, 2400);
    playBar();
    return true;
  }

  stopRadio() {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }
}

export const shopAudio = new LocalShopAudio();
