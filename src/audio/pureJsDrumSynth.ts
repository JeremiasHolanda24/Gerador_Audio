export type PureJsDrumHitId =
  | "rock-kick"
  | "rock-snare"
  | "rock-snare-fill"
  | "rock-snare-ghost"
  | "elec-kick"
  | "elec-clap"
  | "lofi-kick"
  | "lofi-snare"
  | "lofi-ghost"
  | "orch-timp-a"
  | "orch-timp-b"
  | "orch-cym"
  | "orch-roll"
  | "hat-elec-open"
  | "hat-elec-closed"
  | "hat-lofi"
  | "hat-rock-down"
  | "hat-rock-up"
  | "hat-rock-crash"
  | "bossa-kick"
  | "bossa-rim"
  | "bossa-shaker"
  | "reggae-kick"
  | "reggae-rim"
  | "trap-808"
  | "trap-clap"
  | "trap-hat"
  | "ambient-brush"
  | "fill-tom-hi"
  | "fill-tom-lo";

const PURE_DRUM_HIT_CACHE = new Map<string, Float32Array<ArrayBuffer>>();

export function synthesizePureJsDrumHitPcm(
  id: PureJsDrumHitId,
  sampleRate: number
): Float32Array<ArrayBuffer> {
  const key = `${sampleRate}:${id}`;
  const cached = PURE_DRUM_HIT_CACHE.get(key);
  if (cached) return cached;

  const invSampleRate = 1 / sampleRate;
  const makeBuf = (sec: number) =>
    new Float32Array(new ArrayBuffer(Math.max(64, Math.ceil(sampleRate * sec)) * 4));
  let rng = (0x6d2b79f5 ^ (id.length * 0x1b873593)) | 0;
  const nextWhite = () => {
    rng ^= rng << 13;
    rng ^= rng >>> 17;
    rng ^= rng << 5;
    return rng * 4.656612873077393e-10;
  };

  let out: Float32Array<ArrayBuffer>;

  const renderKick = (
    durSec: number,
    fStart: number,
    fEnd: number,
    sweepSec: number,
    attackSec: number,
    withClick: boolean,
    lpCutoffHz?: number
  ) => {
    const buf = makeBuf(durSec);
    let phase = 0;
    let clickPhase = 0;
    let lpState = 0;
    const lpAlpha = lpCutoffHz
      ? (2 * Math.PI * lpCutoffHz) / (2 * Math.PI * lpCutoffHz + sampleRate)
      : 1;
    const logRatio = Math.log(fEnd / fStart);
    const invDecayDur = 6.4 / Math.max(0.05, durSec - attackSec);
    const invAttack = 1 / attackSec;
    const invSweep = 1 / sweepSec;
    for (let i = 0; i < buf.length; i++) {
      const t = i * invSampleRate;
      const frac = Math.min(1, t * invSweep);
      const f = fStart * Math.exp(logRatio * frac);
      phase += 2 * Math.PI * f * invSampleRate;
      const env =
        t < attackSec
          ? t * invAttack
          : Math.exp(-(t - attackSec) * invDecayDur);
      let sample = Math.sin(phase) * env;
      if (withClick && t < 0.036) {
        const cFrac = Math.min(1, t / 0.024);
        const cf = 840 * Math.exp(Math.log(160 / 840) * cFrac);
        clickPhase += cf * invSampleRate;
        const tri = 4 * Math.abs((clickPhase % 1) - 0.5) - 1;
        const cEnv = t < 0.004 ? t * 250 : Math.exp(-((t - 0.004) * 250));
        sample += tri * cEnv * 0.34;
      }
      if (lpCutoffHz) {
        lpState += lpAlpha * (sample - lpState);
        buf[i] = lpState;
      } else {
        buf[i] = sample;
      }
    }
    return buf;
  };

  const renderMetallicHat = (
    durSec: number,
    peak: number,
    hpHz: number
  ) => {
    const buf = makeBuf(durSec);
    const rc = 1 / (2 * Math.PI * hpHz);
    const alpha = rc / (rc + invSampleRate);
    const invDecayDur = 7.5 / Math.max(0.02, durSec - 0.003);
    const stepA = 3040 * invSampleRate;
    const stepB = 4510 * invSampleRate;
    let prevIn = 0;
    let prevOut = 0;
    let pA = 0;
    let pB = 0;
    for (let i = 0; i < buf.length; i++) {
      const t = i * invSampleRate;
      pA = (pA + stepA) % 1;
      pB = (pB + stepB) % 1;
      const sqA = pA < 0.5 ? 1 : -1;
      const sqB = pB < 0.5 ? 1 : -1;
      const raw = nextWhite() + 0.24 * (sqA + sqB);
      const hp = alpha * (prevOut + raw - prevIn);
      prevIn = raw;
      prevOut = hp;
      const env =
        t < 0.003
          ? t / 0.003
          : Math.exp(-(t - 0.003) * invDecayDur);
      buf[i] = hp * peak * env;
    }
    return buf;
  };

  const renderBandpassNoise = (
    durSec: number,
    centerHz: number,
    q: number,
    attackSec: number,
    peak: number,
    bodySweep?: { fStart: number; fEnd: number; sweepSec: number; level: number; dur: number }
  ) => {
    const buf = makeBuf(durSec);
    const w0 = 2 * Math.PI * centerHz * invSampleRate;
    const alpha = Math.sin(w0) / (2 * q);
    const invA0 = 1 / (1 + alpha);
    const b0 = alpha * invA0;
    const b2 = -alpha * invA0;
    const a1 = (-2 * Math.cos(w0)) * invA0;
    const a2 = (1 - alpha) * invA0;
    const invAttack = 1 / attackSec;
    const invDecayDur = 6.8 / Math.max(0.04, durSec - attackSec);
    const bodyLogRatio = bodySweep
      ? Math.log(bodySweep.fEnd / bodySweep.fStart)
      : 0;
    const bodyInvSweep = bodySweep ? 1 / bodySweep.sweepSec : 0;
    const bodyInvDecay = bodySweep
      ? 6.8 / Math.max(0.04, bodySweep.dur - 0.005)
      : 0;
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    let bodyPhase = 0;

    for (let i = 0; i < buf.length; i++) {
      const t = i * invSampleRate;
      const x0 = nextWhite();
      const y0 = b0 * x0 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x0;
      y2 = y1;
      y1 = y0;

      const nEnv =
        t < attackSec
          ? t * invAttack
          : Math.exp(-(t - attackSec) * invDecayDur);
      let sample = y0 * nEnv * peak;

      if (bodySweep && t < bodySweep.dur) {
        const frac = Math.min(1, t * bodyInvSweep);
        const bf = bodySweep.fStart * Math.exp(bodyLogRatio * frac);
        bodyPhase += bf * invSampleRate;
        const tri = 4 * Math.abs((bodyPhase % 1) - 0.5) - 1;
        const bEnv =
          t < 0.005
            ? t * 200
            : Math.exp(-(t - 0.005) * bodyInvDecay);
        sample += tri * bEnv * bodySweep.level;
      }

      buf[i] = sample;
    }
    return buf;
  };

  switch (id) {
    case "rock-kick":
      out = renderKick(0.28, 155, 46, 0.11, 0.006, true);
      break;
    case "rock-snare":
      out = renderBandpassNoise(0.24, 2250, 0.72, 0.005, 0.44, {
        fStart: 225,
        fEnd: 134,
        sweepSec: 0.09,
        level: 0.34,
        dur: 0.16,
      });
      break;
    case "rock-snare-fill":
      out = renderBandpassNoise(0.22, 2250, 0.72, 0.005, 0.27, {
        fStart: 225,
        fEnd: 134,
        sweepSec: 0.09,
        level: 0.21,
        dur: 0.15,
      });
      break;
    case "rock-snare-ghost":
      out = renderBandpassNoise(0.12, 2100, 0.7, 0.005, 0.11);
      break;
    case "elec-kick":
      out = renderKick(0.25, 142, 43, 0.085, 0.004, false);
      break;
    case "elec-clap":
      out = renderBandpassNoise(0.19, 1850, 0.85, 0.004, 0.44);
      break;
    case "lofi-kick":
      out = renderKick(0.27, 112, 46, 0.12, 0.01, false, 260);
      break;
    case "lofi-snare":
      out = renderBandpassNoise(0.16, 1400, 0.8, 0.008, 0.3);
      break;
    case "lofi-ghost":
      out = renderBandpassNoise(0.1, 1150, 0.8, 0.008, 0.13);
      break;
    case "orch-timp-a":
      out = renderKick(0.62, 92, 52, 0.24, 0.018, false);
      break;
    case "orch-timp-b":
      out = renderKick(0.62, 78, 52, 0.24, 0.018, false);
      break;
    case "orch-cym":
      out = renderBandpassNoise(1.2, 5800, 0.65, 0.28, 0.17);
      break;
    case "orch-roll":
      out = renderBandpassNoise(0.18, 1750, 1.1, 0.01, 0.2);
      break;
    case "hat-elec-open":
      out = renderMetallicHat(0.13, 0.17, 7200);
      break;
    case "hat-elec-closed":
      out = renderMetallicHat(0.055, 0.085, 7200);
      break;
    case "hat-lofi":
      out = renderMetallicHat(0.085, 0.08, 5400);
      break;
    case "hat-rock-down":
      out = renderMetallicHat(0.1, 0.16, 6600);
      break;
    case "hat-rock-up":
      out = renderMetallicHat(0.06, 0.09, 6600);
      break;
    case "hat-rock-crash":
      out = renderMetallicHat(0.86, 0.17, 4800);
      break;
    case "bossa-kick":
      out = renderKick(0.29, 98, 52, 0.12, 0.012, false, 320);
      break;
    case "bossa-rim":
      out = renderBandpassNoise(0.065, 1750, 2.2, 0.002, 0.36, {
        fStart: 780,
        fEnd: 460,
        sweepSec: 0.022,
        level: 0.24,
        dur: 0.045,
      });
      break;
    case "bossa-shaker":
      out = renderBandpassNoise(0.06, 5600, 1.4, 0.01, 0.13);
      break;
    case "reggae-kick":
      out = renderKick(0.24, 126, 52, 0.09, 0.006, false, 380);
      break;
    case "reggae-rim":
      out = renderBandpassNoise(0.08, 2250, 2.6, 0.002, 0.42, {
        fStart: 940,
        fEnd: 520,
        sweepSec: 0.02,
        level: 0.28,
        dur: 0.05,
      });
      break;
    case "trap-808":
      out = renderKick(0.56, 132, 39, 0.14, 0.005, true);
      break;
    case "trap-clap":
      out = renderBandpassNoise(0.18, 2150, 0.95, 0.004, 0.48);
      break;
    case "trap-hat":
      out = renderMetallicHat(0.042, 0.12, 8200);
      break;
    case "ambient-brush":
      out = renderBandpassNoise(0.32, 2650, 0.75, 0.045, 0.12);
      break;
    case "fill-tom-hi":
      out = renderKick(0.24, 215, 124, 0.11, 0.005, false);
      break;
    case "fill-tom-lo":
      out = renderKick(0.28, 138, 76, 0.13, 0.006, false);
      break;
  }

  PURE_DRUM_HIT_CACHE.set(key, out);
  return out;
}
