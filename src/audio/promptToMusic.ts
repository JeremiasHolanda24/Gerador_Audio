import {
  ArrangementStructure,
  GuitarTone,
  MasteringProfileId,
  MelodyDensity,
  MelodyEvolutionMode,
  RhythmStyle,
  StudioFinish,
  SynthParams,
  SynthTimbreId,
  TimeSignatureId,
} from "../types/solaris";

export interface PromptInterpretation {
  patch: Partial<SynthParams>;
  suggestedTitle: string;
  appliedSummary: string[];
  recommendedMode: "seamless-loop" | "cinematic";
  source: "ai" | "local";
}

export type AIPromptResponse =
  | { ok: true; result: PromptInterpretation }
  | { ok: false; error: string; code?: string };

export async function interpretMusicPromptWithAI(
  rawPrompt: string,
  currentSeed: number
): Promise<AIPromptResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch("/api/interpret-prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: rawPrompt, currentSeed }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      patch?: Partial<SynthParams>;
      suggestedTitle?: string;
      appliedSummary?: string[];
      recommendedMode?: "seamless-loop" | "cinematic";
    };

    if (!res.ok || !data.patch) {
      return {
        ok: false,
        error:
          data.error ||
          "Não foi possível interpretar sua descrição com a IA agora.",
        code: data.code,
      };
    }

    return {
      ok: true,
      result: {
        patch: data.patch,
        suggestedTitle: data.suggestedTitle || "Criação Musical com IA",
        appliedSummary: Array.isArray(data.appliedSummary)
          ? data.appliedSummary
          : ["Arranjo personalizado pela IA"],
        recommendedMode:
          data.recommendedMode === "cinematic" ? "cinematic" : "seamless-loop",
        source: "ai",
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      error: isTimeout
        ? "A IA demorou demais para responder. Você pode criar sua música agora clicando em \"Criar Música Agora (Sem Limite)\"."
        : "Sem conexão com o servidor de IA. Você pode usar o Motor Local Gratuito.",
      code: isTimeout ? "AI_TIMEOUT" : "NETWORK_ERROR",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

export function interpretMusicPrompt(
  rawPrompt: string,
  currentSeed: number
): PromptInterpretation {
  const text = normalizeText(rawPrompt.trim());

  const isFrenetic = hasAny(text, [
    "frenetic",
    "frenesi",
    "frenetico",
    "frenetica",
    "rapid",
    "veloz",
    "acelerad",
    "agitad",
    "louc",
    "caotic",
    "boss",
    "batalha",
    "corrida",
    "adrenalina",
    "alucinant",
    "intensa",
    "intenso",
  ]);
  const isUpbeat = hasAny(text, [
    "animad",
    "alegre",
    "empolgant",
    "vibrant",
    "feliz",
    "energia",
    "energet",
    "festiv",
    "upbeat",
    "happy",
    "epic",
    "epica",
    "epico",
    "grandios",
    "luminos",
    "positiv",
  ]);
  const isCalm = hasAny(text, [
    "calm",
    "lent",
    "suave",
    "relax",
    "paz",
    "tranquil",
    "dormir",
    "medit",
    "silenci",
    "ambiente",
    "ambient",
    "flutuant",
    "leve",
    "chill",
    "minimal",
  ]);
  const isSadOrDark = hasAny(text, [
    "triste",
    "melancol",
    "sombri",
    "escur",
    "nostalg",
    "solitar",
    "dramatic",
    "misteri",
    "suspense",
    "tens",
  ]);
  const isMetallic = hasAny(text, [
    "metalic",
    "sino",
    "cristal",
    "aco",
    "ferro",
    "robot",
    "maquina",
    "industrial",
    "cyber",
    "futurist",
    "laser",
    "brilhant",
    "agud",
  ]);
  const isElectronic = hasAny(text, [
    "eletronic",
    "synthwave",
    "synth",
    "cyber",
    "neon",
    "danc",
    "disco",
    "futurist",
    "techno",
    "electro",
  ]);
  const isLofi = hasAny(text, [
    "lofi",
    "lo-fi",
    "vinil",
    "fita",
    "cassete",
    "retro",
    "chill",
  ]);
  const isOrchestral = hasAny(text, [
    "orquestr",
    "sinfonic",
    "epic",
    "epica",
    "epico",
    "cinematograf",
    "timpano",
    "aventura",
    "trilha",
  ]);
  const isHeavyRock =
    hasAny(text, ["rock", "pesad", "guitarra", "punk", "hard", "riff"]) ||
    /\bmetal\b/.test(text);
  const isDanzigHardRock = hasAny(text, [
    "danzig",
    "mother",
    "hard rock",
    "heavy rock",
    "guitarra pesada",
    "crunch",
    "overdrive",
  ]);
  const isBossa = hasAny(text, [
    "bossa",
    "samba",
    "mpb",
    "brasileir",
    "carioca",
    "praia",
    "tropical",
  ]);
  const isReggae = hasAny(text, [
    "reggae",
    "dub",
    "ska",
    "jamaic",
    "one drop",
    "one-drop",
    "roots",
  ]);
  const isTrap = hasAny(text, [
    "trap",
    "808",
    "hip hop",
    "hip-hop",
    "hiphop",
    "drill",
    "rap",
  ]);
  const isAmbientPerc = hasAny(text, [
    "percussao ambiente",
    "escova",
    "etere",
    "zen",
    "medit",
    "espacial calmo",
  ]);
  const wantsBrass = hasAny(text, [
    "metais",
    "trompa",
    "trompete",
    "fanfarra",
    "brass",
    "heroic",
    "glorios",
  ]);
  const wantsChoir = hasAny(text, [
    "coro",
    "coral",
    "vozes",
    "choir",
    "catedral",
    "sacr",
    "angelic",
    "celestial",
  ]);
  const wantsRhodes = hasAny(text, [
    "rhodes",
    "piano eletrico",
    "neo soul",
    "neo-soul",
    "jazz",
    "soul",
    "vintage",
  ]);
  const wantsHarpKalimba = hasAny(text, [
    "harpa",
    "kalimba",
    "celta",
    "medieval",
    "magica",
    "encantad",
    "floresta",
    "folclor",
  ]);
  const isSpacey = hasAny(text, [
    "espac",
    "cosmic",
    "galax",
    "nebul",
    "orbital",
    "estrel",
    "universo",
    "vento",
    "sonar",
    "etere",
  ]);
  const isFactorioStyle = hasAny(text, [
    "factorio",
    "fabrica",
    "automac",
    "mecanic",
    "engrenag",
    "esteira",
    "refinaria",
    "poluic",
    "solaris",
    "sentient",
    "industrial",
  ]);
  const wantsCleanStudio = hasAny(text, [
    "limp",
    "estudio",
    "nitid",
    "cristalin",
    "puro",
    "claro",
  ]);
  const wantsSteadyStructure = hasAny(text, [
    "constante",
    "sem parar",
    "energia cheia",
    "direto",
    "do comeco ao fim",
    "do inicio ao fim",
    "mesmo ritmo",
    "batalha",
    "corrida",
  ]);
  const wantsEpicFinale = hasAny(text, [
    "final epico",
    "climax",
    "explos",
    "grandioso final",
    "crescendo final",
    "apoteose",
    "heroic",
  ]);
  const wantsCrescendo = hasAny(text, [
    "crescent",
    "aos poucos",
    "comeca devagar",
    "gradual",
  ]);
  const wantsDelay = hasAny(text, [
    "delay",
    "eco",
    "ecos",
    "ping-pong",
    "ping pong",
    "repetic",
  ]);
  const wantsDryFx = hasAny(text, ["seco", "sem eco", "sem delay"]);
  const wantsDrive = hasAny(text, [
    "drive",
    "distorc",
    "satur",
    "sujo",
    "rasgad",
    "analogic",
    "valvul",
    "quente",
  ]);
  const wantsSwing = hasAny(text, [
    "swing",
    "groove",
    "balanc",
    "jazz",
    "funk",
    "sincop",
    "bossa",
  ]);
  const wantsStraight = hasAny(text, [
    "reto",
    "duro",
    "quantiz",
    "robotic",
    "quadrad",
  ]);
  const wantsLfo = hasAny(text, [
    "lfo",
    "wah",
    "pulsant",
    "filtro movel",
    "oscilant",
    "wobble",
  ]);

  let tempoBpm = 76;
  let progressionIndex = 0; // 0: Am9 contemplative
  let synthTimbre: SynthTimbreId = "analog-strings";
  let arpPatternMode: SynthParams["arpPatternMode"] = "pendulum";
  let rhythmStyle: RhythmStyle = "rock";
  let studioFinish: StudioFinish = "clean-studio";
  let arrangementStructure: ArrangementStructure = "crescendo";
  let melodyDensity: MelodyDensity = "balanced";
  let filterCutoff = 1400;
  let reverbMix = 0.58;
  let synthPadMix = 0.65;
  let subDroneGain = 0.5;
  let cosmicWindGain = 0.36;
  let sonarPulseGain = 0.34;
  let arpeggioGain = 0.48;
  let guitarGain = 0.48;
  let acousticGuitarGain = 0.35;
  let pianoGain = 0.5;
  let violinGain = 0.42;
  let bassGain = 0.52;
  let fluteGain = 0.34;
  let drumsGain = 0.5;
  let swingAmount = 0.08;
  let delayMix = 0.46;
  let driveAmount = 0;
  let lfoDepth = 0.28;
  let lfoRateHz = 0.15;
  let eqLowDb = 0;
  let eqMidDb = 0;
  let eqHighDb = 0;
  let masteringProfile: MasteringProfileId = "clean";
  let timeSignature: TimeSignatureId = "4/4";
  let transposeSemitones = 0;
  let harmonicContrast = false;
  let drumFills = true;
  let melodyEvolution: MelodyEvolutionMode = "call-response";
  let arpFollowChords = false;
  let bassGlide = false;
  let guitarTone: GuitarTone = "clean";
  let recommendedMode: "seamless-loop" | "cinematic" = "seamless-loop";

  const summary: string[] = [];

  if (isSadOrDark) {
    progressionIndex = isFrenetic ? 6 : 3; // 6: Bm7 tense/action, 3: Dm9 dorian
    tempoBpm = 64;
    filterCutoff = 920;
    reverbMix = 0.76;
    violinGain = 0.72;
    pianoGain = 0.66;
    bassGain = 0.58;
    fluteGain = 0.48;
    subDroneGain = 0.68;
    synthTimbre = "orbital-bass";
    studioFinish = "deep-space";
    summary.push("Harmonia dramática e profunda");
  }

  if (isCalm && !isFrenetic) {
    progressionIndex = isLofi ? 7 : isSadOrDark ? 3 : 1; // 7: Cm9 lofi, 1: Fmaj9 warm
    tempoBpm = 58;
    filterCutoff = 880;
    reverbMix = 0.78;
    drumsGain = isAmbientPerc ? 0.28 : 0.14;
    guitarGain = 0.14;
    acousticGuitarGain = 0.68;
    pianoGain = 0.7;
    violinGain = 0.56;
    fluteGain = 0.62;
    bassGain = 0.38;
    cosmicWindGain = 0.52;
    rhythmStyle = isLofi ? "lofi" : isAmbientPerc ? "ambient" : "orchestral";
    studioFinish = isLofi ? "retro-lofi" : "deep-space";
    melodyDensity = "minimal";
    arpPatternMode = "cosmic-scatter";
    summary.push("Andamento calmo com densidade minimalista");
  }

  if (isUpbeat) {
    progressionIndex = isHeavyRock || isElectronic ? 5 : 2; // 5: G major bright, 2: C Lydian
    tempoBpm = Math.max(tempoBpm, 96);
    filterCutoff = Math.max(filterCutoff, 2450);
    reverbMix = 0.5;
    pianoGain = 0.64;
    drumsGain = 0.72;
    guitarGain = 0.68;
    bassGain = 0.66;
    arpeggioGain = 0.66;
    arpPatternMode = "ascending";
    arpFollowChords = true;
    recommendedMode = "cinematic";
    summary.push("Clima animado e brilhante");
  }

  if (isMetallic) {
    synthTimbre = "fm-bells";
    filterCutoff = Math.max(filterCutoff, 3300);
    sonarPulseGain = 0.76;
    arpeggioGain = Math.max(arpeggioGain, 0.74);
    reverbMix = isFrenetic ? 0.46 : 0.66;
    rhythmStyle = isHeavyRock ? "rock" : "electronic";
    summary.push("Timbre metálico cristalino (Sinos FM)");
  }

  if (isElectronic) {
    rhythmStyle = "electronic";
    progressionIndex = isSadOrDark ? 6 : 4; // 4: Em9 Rock/Synth
    bassGain = Math.max(bassGain, 0.74);
    arpeggioGain = Math.max(arpeggioGain, 0.72);
    drumsGain = Math.max(drumsGain, 0.74);
    tempoBpm = Math.max(tempoBpm, 108);
    if (!isMetallic) synthTimbre = "analog-strings";
    summary.push("Batida Eletrônica / Synthwave 4x4");
  }

  if (isLofi) {
    rhythmStyle = "lofi";
    studioFinish = "retro-lofi";
    progressionIndex = 7; // Cm9 Lo-Fi
    tempoBpm = Math.min(tempoBpm, 74);
    pianoGain = Math.max(pianoGain, 0.68);
    acousticGuitarGain = Math.max(acousticGuitarGain, 0.54);
    bassGain = Math.max(bassGain, 0.56);
    guitarGain = Math.min(guitarGain, 0.25);
    melodyDensity = "minimal";
    summary.push("Ritmo Lo-Fi em Dó Menor com textura retrô");
  }

  if (isBossa) {
    rhythmStyle = "bossa";
    synthTimbre = wantsRhodes || !isMetallic ? "electric-rhodes" : synthTimbre;
    progressionIndex = 1; // Fmaj9 caloroso
    tempoBpm = Math.max(72, Math.min(92, tempoBpm || 82));
    acousticGuitarGain = Math.max(acousticGuitarGain, 0.78);
    pianoGain = Math.max(pianoGain, 0.64);
    fluteGain = Math.max(fluteGain, 0.56);
    bassGain = Math.max(bassGain, 0.62);
    drumsGain = Math.max(drumsGain, 0.54);
    guitarGain = Math.min(guitarGain, 0.25);
    swingAmount = Math.max(swingAmount, 0.2);
    arpFollowChords = true;
    studioFinish = "clean-studio";
    summary.push("Groove Bossa Nova com violão, flauta e Rhodes");
  }

  if (isReggae) {
    rhythmStyle = "reggae";
    synthTimbre = "space-organ";
    progressionIndex = 0; // Am9
    tempoBpm = Math.max(66, Math.min(84, tempoBpm || 74));
    bassGain = Math.max(bassGain, 0.82);
    guitarGain = Math.max(guitarGain, 0.62);
    drumsGain = Math.max(drumsGain, 0.64);
    subDroneGain = Math.max(subDroneGain, 0.68);
    delayMix = Math.max(delayMix, 0.64);
    bassGlide = true;
    summary.push("Groove Reggae / Dub com one-drop e grave deslizante");
  }

  if (isTrap) {
    rhythmStyle = "trap";
    synthTimbre = isSadOrDark || wantsChoir ? "vocal-choir" : "orbital-bass";
    progressionIndex = isSadOrDark ? 6 : 7;
    tempoBpm = isFrenetic ? 132 : 70;
    drumsGain = Math.max(drumsGain, 0.84);
    bassGain = Math.max(bassGain, 0.86);
    subDroneGain = Math.max(subDroneGain, 0.8);
    arpeggioGain = Math.max(arpeggioGain, 0.6);
    eqLowDb = Math.max(eqLowDb, 3.5);
    bassGlide = true;
    arpFollowChords = true;
    summary.push("Batida Trap / Sub-808 com grave deslizante");
  }

  if (isAmbientPerc && !isLofi && !isBossa && !isReggae && !isTrap) {
    rhythmStyle = "ambient";
    drumsGain = Math.max(0.24, Math.min(drumsGain, 0.38));
    reverbMix = Math.max(reverbMix, 0.78);
    summary.push("Percussão ambiente sutil e espaçosa");
  }

  if (isOrchestral && !isHeavyRock && !isElectronic && !isBossa && !isTrap) {
    rhythmStyle = "orchestral";
    progressionIndex = isSadOrDark ? 3 : 2;
    violinGain = Math.max(violinGain, 0.78);
    fluteGain = Math.max(fluteGain, 0.62);
    pianoGain = Math.max(pianoGain, 0.68);
    drumsGain = Math.max(drumsGain, 0.62);
    harmonicContrast = true;
    recommendedMode = "cinematic";
    summary.push("Arranjo orquestral com tímpanos, violino e contraste de ponte");
  }

  if (isFrenetic) {
    tempoBpm = isUpbeat ? 128 : 122;
    progressionIndex = isSadOrDark ? 6 : 4;
    filterCutoff = Math.max(filterCutoff, 3200);
    reverbMix = 0.36;
    arpeggioGain = 0.86;
    arpPatternMode = "cosmic-scatter";
    melodyDensity = "rich";
    melodyEvolution = "improvised";
    drumsGain = 0.88;
    bassGain = Math.max(bassGain, 0.76);
    guitarGain = Math.max(guitarGain, 0.78);
    acousticGuitarGain = 0.1;
    violinGain = isMetallic ? 0.28 : 0.48;
    recommendedMode = "cinematic";
    summary.push(`Ritmo intenso (${tempoBpm} BPM) com densidade rica`);
  }

  if (isHeavyRock) {
    rhythmStyle = "rock";
    progressionIndex = 4; // Em9 Rock
    guitarGain = 0.84;
    bassGain = Math.max(bassGain, 0.76);
    drumsGain = Math.max(drumsGain, 0.84);
    subDroneGain = Math.max(subDroneGain, 0.66);
    filterCutoff = Math.max(filterCutoff, 2400);
    if (isDanzigHardRock || wantsDrive || /\bmetal\b/.test(text) || hasAny(text, ["riff", "hard", "pesad"])) {
      guitarTone = "crunch-rock";
    }
    if (!isMetallic) {
      synthTimbre = "space-organ";
    }
    summary.push(
      guitarTone === "crunch-rock"
        ? "Guitarra crunch estilo hard rock, baixo e bateria marcante"
        : "Guitarra limpa estilo rock, baixo e bateria marcante"
    );
  }

  // Dedicated timbre overrides when explicitly requested
  if (wantsBrass) {
    synthTimbre = "epic-brass";
    filterCutoff = Math.max(filterCutoff, 2100);
    synthPadMix = Math.max(synthPadMix, 0.82);
    harmonicContrast = true;
    summary.push("Timbre de Metais / Trompas Épicas");
  } else if (wantsChoir) {
    synthTimbre = "vocal-choir";
    reverbMix = Math.max(reverbMix, 0.74);
    synthPadMix = Math.max(synthPadMix, 0.8);
    summary.push("Camada de Coro Vocal Etéreo");
  } else if (wantsRhodes) {
    synthTimbre = "electric-rhodes";
    arpFollowChords = true;
    swingAmount = Math.max(swingAmount, 0.22);
    summary.push("Piano Elétrico Rhodes vintage");
  } else if (wantsHarpKalimba) {
    synthTimbre = "kalimba-harp";
    arpeggioGain = Math.max(arpeggioGain, 0.72);
    arpFollowChords = true;
    summary.push("Dedilhado de Harpa / Kalimba Orgânica");
  }

  // Specialized world/modal scales (8..11)
  if (hasAny(text, ["frigio", "arabe", "deserto", "egipci", "flamenc"])) {
    progressionIndex = 8;
    summary.push("Escala Frígio Épico / Oriental");
  } else if (hasAny(text, ["japones", "anime", "sakura", "koto", "samurai", "zen"])) {
    progressionIndex = 9;
    synthTimbre = wantsBrass ? "epic-brass" : "kalimba-harp";
    summary.push("Escala Hirajoshi Japonesa");
  } else if (hasAny(text, ["neoclassic", "barroc", "bach", "gotico", "vivaldi"])) {
    progressionIndex = 10;
    violinGain = Math.max(violinGain, 0.82);
    summary.push("Escala Menor Harmônica Neoclássica");
  } else if (hasAny(text, ["funk", "mixolidi", "groove"])) {
    progressionIndex = 11;
    bassGain = Math.max(bassGain, 0.78);
    swingAmount = Math.max(swingAmount, 0.24);
    summary.push("Escala Mixolídio Funk & Groove");
  }

  if (isSpacey) {
    cosmicWindGain = Math.max(cosmicWindGain, 0.7);
    sonarPulseGain = Math.max(sonarPulseGain, 0.65);
    reverbMix = Math.max(reverbMix, 0.74);
    synthPadMix = Math.max(synthPadMix, 0.78);
    fluteGain = Math.max(fluteGain, 0.48);
    if (!isLofi) studioFinish = "deep-space";
    summary.push("Ambiência ampla com textura atmosférica");
  }

  let useCustomDrumPattern = false;
  let customDrumPattern: SynthParams["customDrumPattern"];
  let sectionTimeline: SynthParams["sectionTimeline"];

  if (isFactorioStyle && !isLofi) {
    progressionIndex = isSadOrDark || isFrenetic ? 6 : 3;
    tempoBpm = isFrenetic ? 104 : isSadOrDark ? 86 : 78;
    filterCutoff = isMetallic ? 1850 : 1140;
    reverbMix = Math.max(reverbMix, 0.72);
    synthTimbre = isMetallic ? "fm-bells" : "orbital-bass";
    rhythmStyle = isOrchestral ? "orchestral" : "electronic";
    studioFinish = "deep-space";
    arpPatternMode = "pendulum";
    melodyDensity = isFrenetic ? "rich" : "balanced";
    synthPadMix = Math.max(synthPadMix, 0.72);
    subDroneGain = Math.max(subDroneGain, 0.76);
    cosmicWindGain = Math.max(cosmicWindGain, 0.58);
    sonarPulseGain = Math.max(sonarPulseGain, 0.68);
    arpeggioGain = Math.max(arpeggioGain, 0.68);
    bassGain = Math.max(bassGain, 0.68);
    guitarGain = Math.max(guitarGain, 0.52);
    pianoGain = Math.min(pianoGain, 0.44);
    fluteGain = Math.min(fluteGain, 0.14);
    acousticGuitarGain = Math.min(acousticGuitarGain, 0.15);
    drumsGain = isFrenetic ? 0.68 : 0.48;
    swingAmount = wantsSwing ? 0.24 : 0.04;
    delayMix = wantsDryFx ? 0.15 : 0.56;
    driveAmount = Math.max(driveAmount, isFrenetic ? 0.34 : 0.22);
    lfoDepth = Math.max(lfoDepth, 0.42);
    lfoRateHz = 0.18;
    useCustomDrumPattern = true;
    customDrumPattern = {
      kick: [
        true, false, false, false, false, false, true, false,
        true, false, false, false, true, false, false, false,
      ],
      snare: [
        false, false, false, false, true, false, false, true,
        false, false, false, false, true, false, false, false,
      ],
      hat: [
        true, false, true, true, true, false, true, false,
        true, true, true, false, true, false, true, true,
      ],
    };
    sectionTimeline = {
      A: ["pad", "sub", "wind", "sonar", "arp"],
      B: ["pad", "sub", "wind", "sonar", "arp", "bass", "guitar", "drums"],
      climax: [
        "pad", "sub", "wind", "sonar", "arp",
        "bass", "guitar", "piano", "violin", "drums",
      ],
      bridge: ["pad", "sub", "wind", "sonar", "piano", "guitar"],
    };
    summary.push(
      "Clima espacial industrial com arpejo mecânico (estilo Factorio)"
    );
  } else if (isDanzigHardRock && !isLofi && !isBossa) {
    progressionIndex = 6; // Bm7 / power chords B5 - G5 - E5 - F#5
    tempoBpm = isFrenetic ? 134 : 128;
    filterCutoff = 2900;
    reverbMix = 0.28;
    delayMix = wantsDelay ? 0.45 : 0.16;
    driveAmount = Math.max(driveAmount, 0.24);
    synthTimbre = "space-organ";
    rhythmStyle = "rock";
    studioFinish = "clean-studio";
    arrangementStructure = "crescendo";
    melodyDensity = "balanced";
    guitarTone = "crunch-rock";
    guitarGain = 0.88;
    bassGain = 0.82;
    drumsGain = 0.86;
    synthPadMix = 0.24;
    subDroneGain = 0.22;
    cosmicWindGain = 0.08;
    sonarPulseGain = 0;
    arpeggioGain = 0.12;
    acousticGuitarGain = 0;
    pianoGain = 0;
    violinGain = 0;
    fluteGain = 0;
    swingAmount = wantsSwing ? 0.14 : 0.02;
    eqLowDb = 2.5;
    eqMidDb = 1.5;
    eqHighDb = 1;
    masteringProfile = "industrial-weight";
    useCustomDrumPattern = true;
    customDrumPattern = {
      kick: [
        true, false, false, false, false, false, true, false,
        true, false, false, false, false, false, true, false,
      ],
      snare: [
        false, false, false, false, true, false, false, false,
        false, false, false, false, true, false, false, false,
      ],
      hat: [
        true, false, true, false, true, false, true, false,
        true, false, true, false, true, false, true, false,
      ],
    };
    sectionTimeline = {
      A: ["guitar", "bass", "drums"],
      B: ["guitar", "bass", "drums", "pad"],
      climax: ["guitar", "bass", "drums", "pad", "sub", "arp"],
      bridge: ["guitar", "bass", "drums"],
    };
    summary.push(
      "Paleta Hard Rock anos 80 (guitarra crunch, baixo firme e bateria rock)"
    );
  }

  // Time signature detection (Pillar 3)
  if (hasAny(text, ["valsa", "waltz", "3/4", "ternari"])) {
    timeSignature = "3/4";
    summary.push("Compasso 3/4 (Valsa)");
  } else if (hasAny(text, ["6/8", "celta", "balada", "fluido", "barcarol"])) {
    timeSignature = "6/8";
    summary.push("Compasso 6/8 fluido");
  } else if (hasAny(text, ["5/4", "assimetric", "progressivo", "impar"])) {
    timeSignature = "5/4";
    summary.push("Compasso 5/4 progressivo");
  }

  // Transpose & Harmonic Contrast (Pillar 3)
  if (hasAny(text, ["tom mais agudo", "subir tom", "mais alto no tom"])) {
    transposeSemitones = 2;
    summary.push("Transposição +2 semitons");
  } else if (hasAny(text, ["tom mais grave", "descer tom", "tom escuro"])) {
    transposeSemitones = -2;
    summary.push("Transposição -2 semitons");
  }

  if (
    hasAny(text, [
      "modulac",
      "contraste",
      "ponte dramatica",
      "mudanca de tom",
      "aventura",
    ])
  ) {
    harmonicContrast = true;
    summary.push("Contraste harmônico entre ponte e clímax");
  }

  // Fills, Evolution, Arp chords & Bass glide (Pillars 2 & 4)
  if (hasAny(text, ["sem virada", "sem viradas", "batida reta fixa"])) {
    drumFills = false;
  } else if (hasAny(text, ["virada", "viradas", "fill"])) {
    drumFills = true;
  }

  if (hasAny(text, ["motivo fixo", "repetitiv", "ostinato"])) {
    melodyEvolution = "static";
  } else if (hasAny(text, ["improvis", "solo variado", "melodia livre"])) {
    melodyEvolution = "improvised";
    summary.push("Evolução melódica variada");
  }

  if (hasAny(text, ["arpejo nos acordes", "arpejo harmonico"])) {
    arpFollowChords = true;
  }
  if (hasAny(text, ["glide", "slide", "portamento", "deslizante"])) {
    bassGlide = true;
    summary.push("Baixo com glide (portamento)");
  }

  if (wantsCleanStudio) {
    studioFinish = "clean-studio";
    masteringProfile = "clean";
    summary.push("Acabamento Estúdio Limpo");
  }

  if (isFactorioStyle && !isLofi) {
    masteringProfile = "industrial-weight";
  } else if (isLofi) {
    masteringProfile = "lofi-tape";
  } else if (isOrchestral || isUpbeat || wantsBrass) {
    masteringProfile = "cinema-epic";
  }

  if (hasAny(text, ["mais grave", "grave pesado", "subgrave forte", "bass boost"])) {
    eqLowDb = 4;
    summary.push("EQ com reforço nos graves (+4 dB)");
  } else if (hasAny(text, ["menos grave", "grave leve"])) {
    eqLowDb = -4;
  }
  if (hasAny(text, ["mais medio", "medios presentes", "mais corpo"])) {
    eqMidDb = 3;
  }
  if (hasAny(text, ["mais agudo", "mais brilho", "cristalin"])) {
    eqHighDb = 4;
  } else if (hasAny(text, ["abafado", "menos agudo", "suave nos agudos"])) {
    eqHighDb = -4;
  }

  if (wantsDryFx) {
    delayMix = 0.05;
    summary.push("Mixagem seca sem ecos longos");
  } else if (wantsDelay) {
    delayMix = 0.72;
    summary.push("Eco/Delay estéreo acentuado");
  } else if (isLofi) {
    delayMix = 0.22;
  }

  if (wantsDrive) {
    driveAmount = Math.max(driveAmount, 0.48);
    summary.push("Drive analógico e saturação quente");
  } else if (isHeavyRock) {
    driveAmount = Math.max(driveAmount, 0.28);
  } else if (isElectronic) {
    driveAmount = Math.max(driveAmount, 0.14);
  }

  if (wantsSwing) {
    swingAmount = Math.max(swingAmount, 0.34);
    summary.push("Groove com balanço (Swing)");
  } else if (isLofi && !wantsStraight) {
    swingAmount = Math.max(swingAmount, 0.26);
  } else if (wantsStraight) {
    swingAmount = 0;
  }

  if (wantsLfo) {
    lfoDepth = Math.max(lfoDepth, 0.76);
    lfoRateHz = isFrenetic ? 1.8 : 0.65;
    summary.push("Modulação LFO pulsante no filtro");
  } else if (isSpacey) {
    lfoDepth = Math.max(lfoDepth, 0.46);
  }

  const noDrums = hasAny(text, ["sem bateria", "sem batida", "sem percuss"]);
  const noGuitar = hasAny(text, ["sem guitarra", "sem rock"]);
  const noViolin = hasAny(text, ["sem violino"]);
  const noPiano = hasAny(text, ["sem piano"]);
  const noAcoustic = hasAny(text, ["sem violao"]);
  const noBass = hasAny(text, ["sem baixo", "sem grave"]);
  const noFlute = hasAny(text, ["sem flauta"]);

  if (hasAny(text, ["bateria", "batida", "percuss"]) && !noDrums) {
    drumsGain = Math.max(drumsGain, 0.82);
    summary.push("Bateria reforçada");
  }
  if (hasAny(text, ["guitarra"]) && !noGuitar) {
    guitarGain = Math.max(guitarGain, 0.82);
    summary.push("Guitarra em destaque");
  }
  if (hasAny(text, ["baixo", "groove"]) && !noBass) {
    bassGain = Math.max(bassGain, 0.82);
    summary.push("Baixo elétrico em destaque");
  }
  if (hasAny(text, ["flauta", "sopro"]) && !noFlute) {
    fluteGain = Math.max(fluteGain, 0.76);
    summary.push("Flauta em destaque");
  }
  if (hasAny(text, ["piano", "teclado"]) && !noPiano) {
    pianoGain = Math.max(pianoGain, 0.78);
    summary.push("Piano em destaque");
  }
  if (hasAny(text, ["violino", "orquestr"]) && !noViolin) {
    violinGain = Math.max(violinGain, 0.78);
    summary.push("Violino solo em destaque");
  }
  if (hasAny(text, ["violao", "acustic", "folk"]) && !noAcoustic) {
    acousticGuitarGain = Math.max(acousticGuitarGain, 0.78);
    summary.push("Violão acústico em destaque");
  }

  if (noDrums) {
    drumsGain = 0;
    summary.push("Sem bateria");
  }
  if (noGuitar) {
    guitarGain = 0;
    summary.push("Sem guitarra");
  }
  if (noBass) {
    bassGain = 0;
    summary.push("Sem baixo");
  }
  if (noFlute) {
    fluteGain = 0;
    summary.push("Sem flauta");
  }
  if (noViolin) {
    violinGain = 0;
    summary.push("Sem violino");
  }
  if (noPiano) {
    pianoGain = 0;
    summary.push("Sem piano");
  }
  if (noAcoustic) {
    acousticGuitarGain = 0;
    summary.push("Sem violão");
  }

  if (hasAny(text, ["so piano", "apenas piano"])) {
    drumsGain = 0;
    guitarGain = 0;
    bassGain = 0;
    acousticGuitarGain = hasAny(text, ["violao"]) ? 0.72 : 0;
    violinGain = hasAny(text, ["violino"]) ? 0.74 : 0;
    fluteGain = hasAny(text, ["flauta"]) ? 0.68 : 0;
    pianoGain = 0.88;
    synthPadMix = 0.35;
    arpeggioGain = 0.18;
    summary.push("Foco intimista no piano");
  } else if (hasAny(text, ["so violao", "apenas violao"])) {
    drumsGain = 0;
    guitarGain = 0;
    bassGain = 0;
    pianoGain = hasAny(text, ["piano"]) ? 0.65 : 0;
    violinGain = hasAny(text, ["violino"]) ? 0.68 : 0;
    fluteGain = hasAny(text, ["flauta"]) ? 0.68 : 0;
    acousticGuitarGain = 0.88;
    synthPadMix = 0.32;
    arpeggioGain = 0.16;
    summary.push("Foco acústico no violão");
  }

  if (wantsSteadyStructure && !wantsEpicFinale) {
    arrangementStructure = "steady";
    summary.push("Estrutura Constante com energia firme");
  } else if (wantsEpicFinale || (isOrchestral && !wantsCrescendo)) {
    arrangementStructure = "epic-finale";
    summary.push("Estrutura Final Épico com clímax intenso");
  } else if (wantsCrescendo) {
    arrangementStructure = "crescendo";
    summary.push("Estrutura Crescente gradual");
  }

  if (summary.length === 0) {
    summary.push("Arranjo equilibrado com banda completa");
  }

  const cleanedWords = rawPrompt
    .trim()
    .replace(
      /^(quero|crie|faca|faça|gere|uma|um|musica|música|som|tema|com|de|para)\s+/gi,
      ""
    )
    .slice(0, 42)
    .trim();
  const suggestedTitle = cleanedWords
    ? `${cleanedWords.charAt(0).toUpperCase()}${cleanedWords.slice(1)}`
    : "Criação Musical Personalizada";

  return {
    patch: {
      tempoBpm,
      progressionIndex,
      synthTimbre,
      arpPatternMode,
      rhythmStyle,
      studioFinish,
      arrangementStructure,
      melodyDensity,
      filterCutoff,
      reverbMix,
      synthPadMix,
      subDroneGain,
      cosmicWindGain,
      sonarPulseGain,
      arpeggioGain,
      guitarGain,
      acousticGuitarGain,
      pianoGain,
      violinGain,
      bassGain,
      fluteGain,
      drumsGain,
      swingAmount,
      delayMix,
      driveAmount,
      lfoDepth,
      lfoRateHz,
      eqLowDb,
      eqMidDb,
      eqHighDb,
      masteringProfile,
      timeSignature,
      transposeSemitones,
      harmonicContrast,
      drumFills,
      melodyEvolution,
      arpFollowChords,
      bassGlide,
      guitarTone,
      useCustomDrumPattern,
      customDrumPattern,
      useCustomMelodySteps: false,
      useCustomBassSteps: false,
      sectionTimeline,
      melodySeed: currentSeed + 1,
      soloedInstruments: [],
      mutedInstruments: [],
    },
    suggestedTitle,
    appliedSummary: Array.from(new Set(summary)),
    recommendedMode,
    source: "local",
  };
}
