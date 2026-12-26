import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { toFirestoreSynthParams } from "../../src/lib/cloudSynthParams";
import {
  DEFAULT_SYNTH_PARAMS,
  THEME_PRESETS,
} from "../../src/data/presets";

// Os 12 ataques descritos em security_spec.md, sempre partindo de uma faixa
// válida para que cada teste falhe só pelo motivo que descreve.

let env: RulesTestEnvironment;

const track = (overrides: Record<string, unknown> = {}) => ({
  id: "track-1",
  ownerId: "uidA",
  title: "Minha música",
  description: "",
  engineLabel: "Estúdio Web",
  durationSeconds: 30,
  bpm: 72,
  exportMode: "seamless-loop",
  timbre: "analog-strings",
  format: "mp3",
  fileExtension: "mp3",
  byteLength: 1000,
  savingsPercent: 50,
  createdAtLabel: "Agora",
  coverSeed: 1,
  // o mesmo formato que o app envia
  synthParams: toFirestoreSynthParams(DEFAULT_SYNTH_PARAMS),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
});

const db = (uid = "uidA", emailVerified = true) =>
  env
    .authenticatedContext(uid, { email_verified: emailVerified })
    .firestore();

const PATH = "users/uidA/tracks/track-1";

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-estudio",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env?.cleanup());

describe("regras do Firestore", () => {
  it("aceita uma faixa válida do próprio dono", async () => {
    await assertSucceeds(setDoc(doc(db(), PATH), track()));
    await assertSucceeds(getDoc(doc(db(), PATH)));
  });

  it.each(THEME_PRESETS.map((t) => [t.id, t.synthConfig] as const))(
    "aceita os parâmetros do tema %s",
    async (_id, config) => {
      const synthParams = toFirestoreSynthParams({
        ...DEFAULT_SYNTH_PARAMS,
        ...config,
      });
      await assertSucceeds(
        setDoc(doc(db(), PATH), track({ synthParams, isFavorite: false }))
      );
    }
  );

  it("permite favoritar uma faixa existente", async () => {
    await assertSucceeds(setDoc(doc(db(), PATH), track()));
    await assertSucceeds(
      updateDoc(doc(db(), PATH), {
        isFavorite: true,
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("aceita o maior conjunto de parâmetros, ao criar e ao atualizar", async () => {
    const all = [
      "piano", "violin", "acousticGuitar", "guitar", "bass", "flute",
      "drums", "pad", "sub", "wind", "sonar", "arp",
    ] as const;
    const beats = Array.from({ length: 16 }, (_, i) => i % 2 === 0);
    const notes = Array.from({ length: 16 }, (_, i) => i % 8);
    const synthParams = toFirestoreSynthParams({
      ...DEFAULT_SYNTH_PARAMS,
      mutedInstruments: [...all],
      soloedInstruments: [...all],
      sectionTimeline: {
        A: [...all],
        B: [...all],
        climax: [...all],
        bridge: [...all],
      },
      useCustomDrumPattern: true,
      customDrumPattern: { kick: beats, snare: beats, hat: beats },
      useCustomMelodySteps: true,
      customMelodySteps: notes,
      useCustomBassSteps: true,
      customBassSteps: notes,
    });
    expect(Object.keys(synthParams)).toHaveLength(50);
    await assertSucceeds(
      setDoc(doc(db(), PATH), track({ synthParams, isFavorite: true }))
    );
    await assertSucceeds(
      updateDoc(doc(db(), PATH), {
        synthParams,
        title: "Outro título",
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(db(), "users/uidA/presets/preset-1"), {
        id: "preset-1",
        ownerId: "uidA",
        name: "Meu preset",
        createdAtLabel: "Agora",
        synthParams,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("recusa parâmetro fora da faixa ou de outro tipo", async () => {
    for (const bad of [{ pianoGain: "1" }, { pianoGain: 2 }, { rhythmStyle: "x" }]) {
      const synthParams = { ...track().synthParams, ...bad };
      await assertFails(setDoc(doc(db(), PATH), track({ synthParams })));
    }
  });

  it("recusa padrão de bateria grande demais", async () => {
    const synthParams = {
      ...track().synthParams,
      customDrumPattern: { kick: Array(64).fill(true), snare: [], hat: [] },
    };
    await assertFails(setDoc(doc(db(), PATH), track({ synthParams })));
  });

  it("1. recusa escrita sem login", async () => {
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(anon, PATH), track()));
  });

  it("2. recusa e-mail não verificado", async () => {
    await assertFails(setDoc(doc(db("uidA", false), PATH), track()));
  });

  it("3. recusa acesso de outro usuário", async () => {
    await assertFails(setDoc(doc(db("uidB"), PATH), track()));
    await assertFails(getDoc(doc(db("uidB"), PATH)));
  });

  it.each([
    ["4. ownerId falso", { ownerId: "uidB" }],
    ["5. campo extra", { isAdmin: true }],
    ["7. data forjada", { createdAt: Timestamp.fromMillis(0) }],
    ["9. duração fora do limite", { durationSeconds: 99999 }],
    ["9. BPM fora do limite", { bpm: 5000 }],
    ["10. título longo demais", { title: "x".repeat(81) }],
  ])("%s", async (_name, overrides) => {
    await assertFails(setDoc(doc(db(), PATH), track(overrides)));
  });

  it("6. recusa ID com mais de 128 caracteres", async () => {
    const id = "x".repeat(129);
    await assertFails(
      setDoc(doc(db(), `users/uidA/tracks/${id}`), track({ id }))
    );
  });

  it("8. recusa mudar o dono de uma faixa existente", async () => {
    await assertSucceeds(setDoc(doc(db(), PATH), track()));
    await assertFails(
      updateDoc(doc(db(), PATH), {
        ownerId: "uidB",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("11. recusa lista de instrumentos grande demais", async () => {
    const synthParams = {
      ...track().synthParams,
      mutedInstruments: Array(20).fill("piano"),
    };
    await assertFails(setDoc(doc(db(), PATH), track({ synthParams })));
  });

  it("12. recusa listar todos os usuários", async () => {
    await assertFails(getDocs(collection(db(), "users")));
  });
});
