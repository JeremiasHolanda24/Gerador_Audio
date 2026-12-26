import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedAi;
}

const PROMPT_SYSTEM_INSTRUCTION = `Você é um produtor musical e designer de som especialista que traduz descrições livres em português para parâmetros exatos de um sintetizador multipista em tempo real.

Progressões harmônicas disponíveis (progressionIndex de 0 a 11):
0: Lá Menor Contemplativo (Am9 · Fmaj7 · Cmaj9 · Em7) - emotiva, versátil
1: Fá Maior Sonhador (Fmaj9 · Dm9 · Bbmaj7 · Csus4) - calorosa, aberta, relaxante
2: Dó Lídio Épico (Cmaj7#11 · D/C · Bm7 · Em9) - heroica, brilhante, cinematográfica
3: Ré Dórico Misterioso (Dm9 · G13 · Am7 · Cmaj7) - dramática, tensa, introspectiva
4: Mi Menor Rock & Synth (Em9 · Cmaj7 · G · D/F#) - energética, rock limpo, synthwave
5: Sol Maior Luminoso (Gmaj9 · D/F# · Em7 · Cadd9) - alegre, positiva, folk/pop
6: Si Menor Tenso / Ação (Bm7 · Gmaj7 · Em9 · F#m7) - batalha, chefe, adrenalina, sombria
7: Dó Menor Lo-Fi / Nostálgico (Cm9 · Abmaj7 · Fm9 · G7sus4) - lo-fi, nostálgica, suave
8: Frígio Épico / Oriental (E · Fmaj7 · Dm7 · G#dim/E) - árabe, deserto, exótica, épica
9: Hirajoshi Japonês (Am · Fmaj7 · Esus4 · Am9) - japonesa, zen, oriental contemplativa
10: Menor Harmônica Neoclássica (Am · Dm7 · E7 · Fmaj7) - barroca, dramática, virtuosa
11: Mixolídio Funk & Groove (D9 · Cadd9 · G7 · Am7/D) - groove, funk, soul, solar

Timbres (synthTimbre): "analog-strings", "fm-bells", "space-organ", "orbital-bass", "epic-brass", "vocal-choir", "electric-rhodes", "kalimba-harp".
Ritmos (rhythmStyle): "rock", "electronic", "lofi", "orchestral", "bossa", "reggae", "trap", "ambient".
Compasso (timeSignature): "4/4" (padrão), "3/4" (valsa), "6/8" (fluido/celta/balada), "5/4" (progressivo/assimétrico).
Transposição (transposeSemitones): inteiro de -6 a 6 semitons (0 = original).
Contraste harmônico (harmonicContrast): true para modular a ponte (-5 semitons) e elevar o clímax (+2 semitons).
Viradas de bateria (drumFills): true para preencher automaticamente o fim de cada 4º compasso.
Evolução melódica (melodyEvolution): "static" (fixa), "call-response" (pergunta e resposta), "improvised" (variada no clímax).
Arpejo nos acordes (arpFollowChords): true para o arpejo seguir exatamente as notas do acorde ativo.
Glide no baixo (bassGlide): true para portamento deslizante entre notas do baixo (ótimo em trap/808, dub, synthwave).
Acabamento (studioFinish): "clean-studio", "deep-space", "retro-lofi".
Perfil de masterização (masteringProfile): "clean", "industrial-weight", "cinema-epic", "lofi-tape".
Estrutura (arrangementStructure): "crescendo", "steady", "epic-finale".
Densidade (melodyDensity): "minimal", "balanced", "rich".
Padrão de arpejo (arpPatternMode): "ascending", "pendulum", "cosmic-scatter".

Regras:
- Se o pedido excluir um instrumento (ex: "sem bateria", "só piano"), zere os instrumentos excluídos (0).
- Ajuste tempoBpm entre 48 e 140 conforme a energia desejada.
- Ajuste filterCutoff (180 a 4200 Hz) para som mais abafado/quente ou mais brilhante/metálico.
- Ajuste também swingAmount (0 a 0.6 para groove/balanço), delayMix (0 a 0.85 para eco estéreo), driveAmount (0 a 1 para saturação analógica/industrial), lfoDepth (0 a 1 para movimento do filtro), lfoRateHz (0.08 a 8 Hz para velocidade do LFO), e equalização opcional eqLowDb / eqMidDb / eqHighDb (-12 a +12 dB) + masteringProfile.
- Timbre da guitarra (guitarTone): "clean" (limpa de estúdio) ou "crunch-rock" (amp valvulado overdrive para hard rock/metal/Danzig/riffs pesados).
- Se o pedido mencionar "Factorio", "fábrica" ou "industrial/mecânico", use escala Ré Dórico (3) ou Si Menor (6), timbre "orbital-bass" ou "fm-bells", ritmo "electronic", acabamento "deep-space", masteringProfile "industrial-weight", andamento 72-90 BPM, subDroneGain/sonarPulseGain/cosmicWindGain/arpeggioGain elevados, driveAmount ~0.25, delayMix ~0.55 e guitarra limpa moderada.
- Se o pedido mencionar "Danzig", "Mother", "hard rock", "guitarra pesada/crunch" ou "rock anos 80", use guitarTone "crunch-rock", escala Si Menor (6) ou Mi Menor (4), ritmo "rock", andamento ~126-132 BPM, guitarGain/bassGain/drumsGain elevados (0.82-0.88), reverb baixo (~0.28), zerando flauta/violino/violão.
- Retorne um título curto e criativo em português em suggestedTitle e uma lista de 2 a 4 tópicos curtos em appliedSummary explicando as escolhas musicais.`;

interface CachedPromptResult {
  expiresAt: number;
  patch: Record<string, unknown>;
  suggestedTitle: string;
  recommendedMode: "seamless-loop" | "cinematic";
  appliedSummary: string[];
}

const PROMPT_CACHE_TTL_MS = 30 * 60 * 1000;
const PROMPT_CACHE_MAX_ENTRIES = 120;
const promptInterpretationCache = new Map<string, CachedPromptResult>();

function normalizeCacheKey(prompt: string): string {
  return prompt.trim().toLowerCase().replace(/\s+/g, " ");
}

function getCachedInterpretation(
  key: string
): CachedPromptResult | undefined {
  const entry = promptInterpretationCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    promptInterpretationCache.delete(key);
    return undefined;
  }
  return entry;
}

function setCachedInterpretation(key: string, value: CachedPromptResult) {
  if (promptInterpretationCache.size >= PROMPT_CACHE_MAX_ENTRIES) {
    const oldestKey = promptInterpretationCache.keys().next().value;
    if (oldestKey) promptInterpretationCache.delete(oldestKey);
  }
  promptInterpretationCache.set(key, value);
}

function isTransientGeminiError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err ?? "");
  return (
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    message.includes("500") ||
    message.includes("DEADLINE_EXCEEDED")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generatePromptArrangementWithRetry(
  ai: GoogleGenAI,
  rawPrompt: string
) {
  const maxRetries = 2;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `Pedido musical do usuário: "${rawPrompt}"`,
        config: {
          systemInstruction: PROMPT_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "suggestedTitle",
              "recommendedMode",
              "appliedSummary",
              "tempoBpm",
              "progressionIndex",
              "synthTimbre",
              "arpPatternMode",
              "rhythmStyle",
              "studioFinish",
              "arrangementStructure",
              "melodyDensity",
              "filterCutoff",
              "reverbMix",
              "synthPadMix",
              "subDroneGain",
              "cosmicWindGain",
              "sonarPulseGain",
              "arpeggioGain",
              "guitarGain",
              "acousticGuitarGain",
              "pianoGain",
              "violinGain",
              "bassGain",
              "fluteGain",
              "drumsGain",
            ],
            properties: {
              suggestedTitle: { type: Type.STRING },
              recommendedMode: {
                type: Type.STRING,
                enum: ["seamless-loop", "cinematic"],
              },
              appliedSummary: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tempoBpm: { type: Type.NUMBER },
              progressionIndex: { type: Type.INTEGER },
              synthTimbre: {
                type: Type.STRING,
                enum: [
                  "analog-strings",
                  "fm-bells",
                  "space-organ",
                  "orbital-bass",
                  "epic-brass",
                  "vocal-choir",
                  "electric-rhodes",
                  "kalimba-harp",
                ],
              },
              arpPatternMode: {
                type: Type.STRING,
                enum: ["ascending", "pendulum", "cosmic-scatter"],
              },
              rhythmStyle: {
                type: Type.STRING,
                enum: [
                  "rock",
                  "electronic",
                  "lofi",
                  "orchestral",
                  "bossa",
                  "reggae",
                  "trap",
                  "ambient",
                ],
              },
              timeSignature: {
                type: Type.STRING,
                enum: ["4/4", "3/4", "6/8", "5/4"],
              },
              transposeSemitones: { type: Type.INTEGER },
              harmonicContrast: { type: Type.BOOLEAN },
              drumFills: { type: Type.BOOLEAN },
              melodyEvolution: {
                type: Type.STRING,
                enum: ["static", "call-response", "improvised"],
              },
              arpFollowChords: { type: Type.BOOLEAN },
              bassGlide: { type: Type.BOOLEAN },
              studioFinish: {
                type: Type.STRING,
                enum: ["clean-studio", "deep-space", "retro-lofi"],
              },
              arrangementStructure: {
                type: Type.STRING,
                enum: ["crescendo", "steady", "epic-finale"],
              },
              melodyDensity: {
                type: Type.STRING,
                enum: ["minimal", "balanced", "rich"],
              },
              filterCutoff: { type: Type.NUMBER },
              reverbMix: { type: Type.NUMBER },
              synthPadMix: { type: Type.NUMBER },
              subDroneGain: { type: Type.NUMBER },
              cosmicWindGain: { type: Type.NUMBER },
              sonarPulseGain: { type: Type.NUMBER },
              arpeggioGain: { type: Type.NUMBER },
              guitarGain: { type: Type.NUMBER },
              guitarTone: {
                type: Type.STRING,
                enum: ["clean", "crunch-rock"],
              },
              acousticGuitarGain: { type: Type.NUMBER },
              pianoGain: { type: Type.NUMBER },
              violinGain: { type: Type.NUMBER },
              bassGain: { type: Type.NUMBER },
              fluteGain: { type: Type.NUMBER },
              drumsGain: { type: Type.NUMBER },
              swingAmount: { type: Type.NUMBER },
              delayMix: { type: Type.NUMBER },
              driveAmount: { type: Type.NUMBER },
              lfoDepth: { type: Type.NUMBER },
              lfoRateHz: { type: Type.NUMBER },
              eqLowDb: { type: Type.NUMBER },
              eqMidDb: { type: Type.NUMBER },
              eqHighDb: { type: Type.NUMBER },
              masteringProfile: {
                type: Type.STRING,
                enum: ["clean", "industrial-weight", "cinema-epic", "lofi-tape"],
              },
            },
          },
        },
      });
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isTransientGeminiError(err)) {
        const baseMs = attempt === 0 ? 700 : 1800;
        const jitterMs = Math.floor(Math.random() * 250);
        await sleep(baseMs + jitterMs);
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function createServer() {
  const isProduction =
    process.env.NODE_ENV === "production" ||
    process.argv.includes("--production");

  const app = express();
  // Atrás de um proxy (Cloud Run, AI Studio), o IP do visitante vem em
  // X-Forwarded-For. Use TRUST_PROXY=0 se o servidor ficar exposto direto.
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  const interpretLimiter = rateLimit({
    windowMs: 60_000,
    limit: Number(process.env.PROMPT_RATE_LIMIT) || 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error:
        "Muitos pedidos à IA em pouco tempo. Aguarde um minuto ou use \"Criar Música Agora\" (Motor Local).",
      code: "RATE_LIMITED",
    },
  });

  app.post("/api/interpret-prompt", interpretLimiter, async (req, res) => {
    const rawPrompt =
      typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    const currentSeed = Number.isFinite(Number(req.body?.currentSeed))
      ? Math.max(0, Math.floor(Number(req.body.currentSeed)))
      : 1;

    if (!rawPrompt) {
      res.status(400).json({
        error: "Descreva a música antes de interpretar com a IA.",
        code: "INVALID_INPUT",
      });
      return;
    }

    if (rawPrompt.length > 600) {
      res.status(400).json({
        error:
          "A descrição está muito longa. Tente resumir em até 600 caracteres.",
        code: "PROMPT_TOO_LONG",
      });
      return;
    }

    const cacheKey = normalizeCacheKey(rawPrompt);
    const cached = getCachedInterpretation(cacheKey);
    if (cached) {
      res.json({
        patch: {
          ...cached.patch,
          melodySeed: currentSeed + 1,
        },
        suggestedTitle: cached.suggestedTitle,
        recommendedMode: cached.recommendedMode,
        appliedSummary: cached.appliedSummary,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Chave GEMINI_API_KEY não configurada em Settings > Secrets. Você pode gerar sua música na hora clicando em \"Criar Música Agora\" (Motor Local sem limites).",
        code: "MISSING_API_KEY",
      });
      return;
    }

    try {
      const response = await generatePromptArrangementWithRetry(ai, rawPrompt);

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error:
            "A IA não retornou uma resposta válida. Tente novamente ou use \"Criar Música Agora\" (Motor Local).",
          code: "EMPTY_RESPONSE",
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const clamp = (v: unknown, min: number, max: number, fb: number) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
      };

      const patch = {
        tempoBpm: Math.round(clamp(parsed.tempoBpm, 48, 140, 82)),
        progressionIndex: Math.round(clamp(parsed.progressionIndex, 0, 11, 0)),
        synthTimbre: parsed.synthTimbre,
        arpPatternMode: parsed.arpPatternMode,
        rhythmStyle: parsed.rhythmStyle,
        timeSignature:
          parsed.timeSignature === "3/4" ||
          parsed.timeSignature === "6/8" ||
          parsed.timeSignature === "5/4"
            ? parsed.timeSignature
            : "4/4",
        transposeSemitones: Math.round(
          clamp(parsed.transposeSemitones, -6, 6, 0)
        ),
        harmonicContrast: parsed.harmonicContrast === true,
        drumFills: parsed.drumFills !== false,
        melodyEvolution:
          parsed.melodyEvolution === "static" ||
          parsed.melodyEvolution === "improvised"
            ? parsed.melodyEvolution
            : "call-response",
        arpFollowChords: parsed.arpFollowChords === true,
        bassGlide: parsed.bassGlide === true,
        studioFinish: parsed.studioFinish,
        arrangementStructure: parsed.arrangementStructure,
        melodyDensity: parsed.melodyDensity,
        filterCutoff: Math.round(clamp(parsed.filterCutoff, 180, 4200, 1400)),
        reverbMix: clamp(parsed.reverbMix, 0, 1, 0.55),
        synthPadMix: clamp(parsed.synthPadMix, 0, 1, 0.6),
        subDroneGain: clamp(parsed.subDroneGain, 0, 1, 0.45),
        cosmicWindGain: clamp(parsed.cosmicWindGain, 0, 1, 0.25),
        sonarPulseGain: clamp(parsed.sonarPulseGain, 0, 1, 0.3),
        arpeggioGain: clamp(parsed.arpeggioGain, 0, 1, 0.48),
        guitarGain: clamp(parsed.guitarGain, 0, 1, 0.4),
        guitarTone:
          parsed.guitarTone === "crunch-rock" ? "crunch-rock" : "clean",
        acousticGuitarGain: clamp(parsed.acousticGuitarGain, 0, 1, 0.35),
        pianoGain: clamp(parsed.pianoGain, 0, 1, 0.55),
        violinGain: clamp(parsed.violinGain, 0, 1, 0.4),
        bassGain: clamp(parsed.bassGain, 0, 1, 0.52),
        fluteGain: clamp(parsed.fluteGain, 0, 1, 0.3),
        drumsGain: clamp(parsed.drumsGain, 0, 1, 0.5),
        swingAmount: clamp(parsed.swingAmount, 0, 0.6, 0.08),
        delayMix: clamp(parsed.delayMix, 0, 0.85, 0.46),
        driveAmount: clamp(parsed.driveAmount, 0, 1, 0),
        lfoDepth: clamp(parsed.lfoDepth, 0, 1, 0.28),
        lfoRateHz: clamp(parsed.lfoRateHz, 0.08, 8, 0.15),
        eqLowDb: Math.round(clamp(parsed.eqLowDb, -12, 12, 0) * 2) / 2,
        eqMidDb: Math.round(clamp(parsed.eqMidDb, -12, 12, 0) * 2) / 2,
        eqHighDb: Math.round(clamp(parsed.eqHighDb, -12, 12, 0) * 2) / 2,
        masteringProfile:
          parsed.masteringProfile === "industrial-weight" ||
          parsed.masteringProfile === "cinema-epic" ||
          parsed.masteringProfile === "lofi-tape"
            ? parsed.masteringProfile
            : "clean",
        melodySeed: currentSeed + 1,
        soloedInstruments: [],
        mutedInstruments: [],
      };

      const suggestedTitle =
        typeof parsed.suggestedTitle === "string" &&
        parsed.suggestedTitle.trim()
          ? parsed.suggestedTitle.trim().slice(0, 60)
          : "Criação Musical com IA";
      const recommendedMode =
        parsed.recommendedMode === "cinematic" ? "cinematic" : "seamless-loop";
      const appliedSummary = Array.isArray(parsed.appliedSummary)
        ? parsed.appliedSummary
            .filter(
              (s): s is string => typeof s === "string" && s.trim().length > 0
            )
            .slice(0, 5)
        : ["Arranjo personalizado pela IA"];

      setCachedInterpretation(cacheKey, {
        expiresAt: Date.now() + PROMPT_CACHE_TTL_MS,
        patch,
        suggestedTitle,
        recommendedMode,
        appliedSummary,
      });

      res.json({
        patch,
        suggestedTitle,
        recommendedMode,
        appliedSummary,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erro ao consultar o modelo de IA.";
      const status =
        message.includes("429") || message.includes("RESOURCE_EXHAUSTED")
          ? 429
          : message.includes("403") ||
              message.includes("400") ||
              message.includes("API_KEY")
            ? 403
            : 502;
      res.status(status).json({
        error:
          status === 429
            ? "O acesso à IA excedeu o limite temporário de requisições ou cota da chave (verifique Settings > Secrets). Você ainda pode criar músicas sem limite agora clicando em \"Criar Música Agora\"."
            : status === 403
              ? "Chave de API inválida ou sem permissão em Settings > Secrets. Você ainda pode criar músicas sem limite agora usando o Motor Local."
              : `Não foi possível interpretar com a IA (${message}). Você pode criar sua música normalmente usando o Motor Local.`,
        code: status === 429 ? "QUOTA_EXCEEDED" : "GEMINI_ERROR",
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Estúdio Musical em http://0.0.0.0:${port} (${isProduction ? "produção" : "desenvolvimento"})`);
  });
}

createServer();
