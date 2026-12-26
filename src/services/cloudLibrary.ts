import { toFirestoreSynthParams } from "../lib/cloudSynthParams";
import { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { sanitizeEngineParams } from "../audio/solarisSynthEngine";
import { DEFAULT_SYNTH_PARAMS } from "../data/presets";
import { db, handleFirestoreError, OperationType } from "../firebase";
import {
  CustomSynthPreset,
  GeneratedTrack,
  SynthParams,
} from "../types/solaris";
import { resolveCoverSeed } from "../utils/coverArtGenerator";

function sanitizeDocId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

const syncedProfileKeys = new Set<string>();

export async function upsertUserProfile(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  const safeName = (user.displayName || user.email?.split("@")[0] || "Musico")
    .trim()
    .slice(0, 80);
  const safeEmail = (user.email || "user@local.invalid").trim().slice(0, 160);
  const cacheKey = `${user.uid}:${safeName}:${safeEmail}`;
  if (syncedProfileKeys.has(cacheKey)) return;

  try {
    await setDoc(
      doc(db, "users", user.uid),
      {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    syncedProfileKeys.add(cacheKey);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserCloudTracks(
  uid: string
): Promise<GeneratedTrack[]> {
  if (!uid) return [];
  const path = `users/${uid}/tracks`;
  try {
    const q = query(
      collection(db, "users", uid, "tracks"),
      orderBy("updatedAt", "desc"),
      limit(24)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const synthParams = sanitizeEngineParams(
        data.synthParams as Partial<SynthParams>,
        typeof data.bpm === "number" ? data.bpm : DEFAULT_SYNTH_PARAMS.tempoBpm,
        data.timbre
      );
      const format =
        data.format === "mp3" ||
        data.format === "flac" ||
        data.format === "opus-webm" ||
        data.format === "wav"
          ? data.format
          : "mp3";
      return {
        id: String(data.id || d.id),
        ownerId: uid,
        title: typeof data.title === "string" ? data.title : "Música do Estúdio",
        description: typeof data.description === "string" ? data.description : "",
        engineLabel:
          typeof data.engineLabel === "string"
            ? data.engineLabel
            : "Sincronizada na nuvem",
        audioUrl: "",
        mimeType:
          format === "mp3"
            ? "audio/mpeg"
            : format === "flac"
              ? "audio/flac"
              : format === "opus-webm"
                ? "audio/webm"
                : "audio/wav",
        durationSeconds:
          typeof data.durationSeconds === "number" ? data.durationSeconds : 30,
        bpm: synthParams.tempoBpm,
        exportMode:
          data.exportMode === "cinematic" ? "cinematic" : "seamless-loop",
        timbre: synthParams.synthTimbre,
        byteLength: typeof data.byteLength === "number" ? data.byteLength : 0,
        format,
        fileExtension:
          typeof data.fileExtension === "string"
            ? data.fileExtension
            : format === "opus-webm"
              ? "webm"
              : format,
        savingsPercent:
          typeof data.savingsPercent === "number" ? data.savingsPercent : 0,
        synthParams,
        coverSeed:
          typeof data.coverSeed === "number" ? data.coverSeed : undefined,
        isFavorite: data.isFavorite === true,
        syncedInCloud: true,
        cachedInDb: false,
        createdAt:
          typeof data.createdAtLabel === "string"
            ? data.createdAtLabel
            : "Nuvem",
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudTrack(
  uid: string,
  track: GeneratedTrack,
  options?: { knownExists?: boolean }
): Promise<GeneratedTrack> {
  const docId = sanitizeDocId(track.id, "track");
  const path = `users/${uid}/tracks/${docId}`;
  const sp = toFirestoreSynthParams(track.synthParams ?? DEFAULT_SYNTH_PARAMS);
  const coverSeed = resolveCoverSeed(
    track.coverSeed,
    track.title,
    track.bpm,
    track.timbre
  );
  const safeTitle = (track.title || "Minha Música").trim().slice(0, 80);
  const safeDesc = (track.description || "").trim().slice(0, 400);
  const format = track.format ?? "mp3";
  const fileExt = (
    track.fileExtension || (format === "opus-webm" ? "webm" : format)
  ).slice(0, 16);

  try {
    const ref = doc(db, "users", uid, "tracks", docId);
    const shouldUpdate =
      options?.knownExists === true
        ? true
        : options?.knownExists === false
          ? false
          : (await getDoc(ref)).exists();

    if (shouldUpdate) {
      await updateDoc(ref, {
        title: safeTitle,
        description: safeDesc,
        coverSeed,
        isFavorite: Boolean(track.isFavorite),
        synthParams: sp,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        ownerId: uid,
        title: safeTitle,
        description: safeDesc,
        engineLabel: (track.engineLabel || "Estúdio Web").slice(0, 120),
        durationSeconds: Math.min(185, Math.max(4, track.durationSeconds || 30)),
        bpm: Math.min(200, Math.max(40, track.bpm || 72)),
        exportMode:
          track.exportMode === "cinematic" ? "cinematic" : "seamless-loop",
        timbre: track.timbre,
        format,
        fileExtension: fileExt,
        byteLength: Math.min(104857600, Math.max(0, track.byteLength || 0)),
        savingsPercent: Math.min(100, Math.max(0, track.savingsPercent || 0)),
        createdAtLabel: (track.createdAt || "Agora").slice(0, 32),
        coverSeed,
        isFavorite: Boolean(track.isFavorite),
        synthParams: sp,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...track,
      id: docId,
      ownerId: uid,
      coverSeed,
      isFavorite: Boolean(track.isFavorite),
      syncedInCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudTrackMetadata(
  uid: string,
  track: GeneratedTrack,
  patch: { title?: string; isFavorite?: boolean }
): Promise<GeneratedTrack> {
  const docId = sanitizeDocId(track.id, "track");
  const path = `users/${uid}/tracks/${docId}`;
  const nextTitle =
    patch.title !== undefined
      ? (patch.title.trim() || track.title || "Minha Música").slice(0, 80)
      : track.title;
  const nextFavorite =
    patch.isFavorite !== undefined ? patch.isFavorite : Boolean(track.isFavorite);
  const updatedTrack: GeneratedTrack = {
    ...track,
    id: docId,
    ownerId: uid,
    title: nextTitle,
    isFavorite: nextFavorite,
    syncedInCloud: true,
  };

  try {
    const ref = doc(db, "users", uid, "tracks", docId);
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.title !== undefined) {
      updatePayload.title = nextTitle;
    }
    if (patch.isFavorite !== undefined) {
      updatePayload.isFavorite = nextFavorite;
    }

    if (track.syncedInCloud) {
      try {
        await updateDoc(ref, updatePayload);
        return updatedTrack;
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        if (code !== "not-found") {
          throw err;
        }
      }
    }

    const existing = await getDoc(ref);
    if (!existing.exists()) {
      return await saveCloudTrack(uid, updatedTrack, { knownExists: false });
    }
    await updateDoc(ref, updatePayload);
    return updatedTrack;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudTrack(
  uid: string,
  trackId: string
): Promise<void> {
  const docId = sanitizeDocId(trackId, "track");
  const path = `users/${uid}/tracks/${docId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "tracks", docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserCloudPresets(
  uid: string
): Promise<CustomSynthPreset[]> {
  if (!uid) return [];
  const path = `users/${uid}/presets`;
  try {
    const q = query(
      collection(db, "users", uid, "presets"),
      orderBy("updatedAt", "desc"),
      limit(24)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: typeof data.name === "string" ? data.name : "Preset",
        createdAt:
          typeof data.createdAtLabel === "string"
            ? data.createdAtLabel
            : "Nuvem",
        params: sanitizeEngineParams(data.synthParams as Partial<SynthParams>),
        syncedInCloud: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudPreset(
  uid: string,
  preset: CustomSynthPreset,
  options?: { knownExists?: boolean }
): Promise<CustomSynthPreset> {
  const docId = sanitizeDocId(preset.id, "preset");
  const path = `users/${uid}/presets/${docId}`;
  const sp = toFirestoreSynthParams(preset.params);
  const safeName = (preset.name || "Meu Preset").trim().slice(0, 60);

  try {
    const ref = doc(db, "users", uid, "presets", docId);
    const shouldUpdate =
      options?.knownExists === true
        ? true
        : options?.knownExists === false
          ? false
          : (await getDoc(ref)).exists();

    if (shouldUpdate) {
      await updateDoc(ref, {
        name: safeName,
        synthParams: sp,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        ownerId: uid,
        name: safeName,
        createdAtLabel: (preset.createdAt || "Agora").slice(0, 32),
        synthParams: sp,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...preset, id: docId, syncedInCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudPreset(
  uid: string,
  presetId: string
): Promise<void> {
  const docId = sanitizeDocId(presetId, "preset");
  const path = `users/${uid}/presets/${docId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "presets", docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
