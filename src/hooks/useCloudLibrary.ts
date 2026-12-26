import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { CustomSynthPreset, GeneratedTrack } from "../types/solaris";
import type { LocalLibrary } from "./useLocalLibrary";

type CloudClient = typeof import("../services/cloudClient");

/** O SDK do Firebase é baixado à parte, depois da primeira renderização. */
const loadCloud = () => import("../services/cloudClient");

/** Login com Google e sincronização de faixas e presets. */
export function useCloudLibrary({
  setTracks,
  tracksRef,
  setCustomPresets,
  customPresetsRef,
}: LocalLibrary) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const userRef = useRef<User | null>(user);
  userRef.current = user;
  const cloudRef = useRef<CloudClient | null>(null);

  const syncCloudForUser = useCallback(async (signedUser: User) => {
    if (!signedUser.uid) return;
    setIsSyncingCloud(true);
    setCloudSyncError(null);

    try {
      const cloud = await loadCloud();
      await cloud.upsertUserProfile(signedUser);
      const [remoteTracks, remotePresets] = await Promise.all([
        cloud.fetchUserCloudTracks(signedUser.uid),
        cloud.fetchUserCloudPresets(signedUser.uid),
      ]);

      const remoteTrackIds = new Set(remoteTracks.map((rt) => rt.id));
      const localTracks = tracksRef.current;

      // Upload local-only tracks when emailVerified
      if (signedUser.emailVerified) {
        const localOnly = localTracks.filter((lt) => !remoteTrackIds.has(lt.id));
        await Promise.all(
          localOnly.slice(0, 8).map(async (lt) => {
            await cloud.saveCloudTrack(signedUser.uid, lt);
          })
        );
      }

      const localById = new Map(localTracks.map((lt) => [lt.id, lt]));
      const mergedTracksMap = new Map<string, GeneratedTrack>();

      for (const lt of localTracks) {
        mergedTracksMap.set(lt.id, {
          ...lt,
          syncedInCloud:
            remoteTrackIds.has(lt.id) ||
            Boolean(signedUser.emailVerified) ||
            lt.syncedInCloud,
          ownerId: lt.ownerId ?? signedUser.uid,
        });
      }
      for (const rt of remoteTracks) {
        const existingLocal = localById.get(rt.id);
        if (existingLocal) {
          mergedTracksMap.set(rt.id, {
            ...rt,
            audioUrl: existingLocal.audioUrl,
            cachedInDb: existingLocal.cachedInDb,
            syncedInCloud: true,
          });
        } else {
          mergedTracksMap.set(rt.id, {
            ...rt,
            syncedInCloud: true,
          });
        }
      }
      setTracks(Array.from(mergedTracksMap.values()).slice(0, 24));

      // Merge Presets
      const remotePresetIds = new Set(remotePresets.map((rp) => rp.id));
      const localPresets = customPresetsRef.current;
      if (signedUser.emailVerified) {
        const localOnlyPresets = localPresets.filter(
          (lp) => !remotePresetIds.has(lp.id)
        );
        await Promise.all(
          localOnlyPresets.slice(0, 8).map(async (lp) => {
            await cloud.saveCloudPreset(signedUser.uid, lp);
          })
        );
      }

      const mergedPresetsMap = new Map<string, CustomSynthPreset>();
      for (const lp of localPresets) {
        mergedPresetsMap.set(lp.id, {
          ...lp,
          syncedInCloud:
            remotePresetIds.has(lp.id) ||
            Boolean(signedUser.emailVerified) ||
            lp.syncedInCloud,
        });
      }
      for (const rp of remotePresets) {
        mergedPresetsMap.set(rp.id, {
          ...rp,
          syncedInCloud: true,
        });
      }
      setCustomPresets(Array.from(mergedPresetsMap.values()).slice(0, 16));
    } catch {
      setCloudSyncError(
        "Não foi possível sincronizar todas as faixas com a nuvem neste momento."
      );
    } finally {
      setIsSyncingCloud(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    loadCloud()
      .then((cloud) => {
        if (cancelled) return;
        cloudRef.current = cloud;
        unsubscribe = cloud.onAuthStateChanged(cloud.auth, (nextUser) => {
          setUser(nextUser);
          setAuthReady(true);
          if (nextUser) {
            void syncCloudForUser(nextUser);
          }
        });
      })
      .catch(() => {
        if (cancelled) return;
        setAuthReady(true);
        setCloudSyncError(
          "Não foi possível carregar o serviço de nuvem. Recarregue a página."
        );
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [syncCloudForUser]);

  const handleSignInGoogle = useCallback(async () => {
    setCloudSyncError(null);
    try {
      // Já carregado pelo efeito acima na maioria dos casos, o que preserva
      // o gesto do usuário exigido para abrir o pop-up.
      const cloud = cloudRef.current ?? (await loadCloud());
      await cloud.signInWithPopup(cloud.auth, cloud.googleProvider);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/popup-closed-by-user") return;
      if (code === "auth/popup-blocked") {
        setCloudSyncError(
          "O navegador bloqueou a janela do Google. Permita pop-ups para entrar com sua conta."
        );
        return;
      }
      setCloudSyncError(
        "Não foi possível conectar com a conta Google agora. Tente novamente."
      );
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    setCloudSyncError(null);
    try {
      const cloud = await loadCloud();
      await cloud.signOut(cloud.auth);
    } catch {
      setCloudSyncError("Erro ao desconectar a conta Google.");
    }
  }, []);

  const handleSyncCloudNow = useCallback(() => {
    const current = userRef.current;
    if (current) {
      void syncCloudForUser(current);
    }
  }, [syncCloudForUser]);

  const handleSaveCustomPreset = useCallback((preset: CustomSynthPreset) => {
    const signedUser = userRef.current;
    const enriched: CustomSynthPreset = {
      ...preset,
      syncedInCloud: Boolean(signedUser?.emailVerified),
    };
    setCustomPresets((prev) => [enriched, ...prev].slice(0, 16));

    if (signedUser?.emailVerified) {
      void loadCloud()
        .then((cloud) => cloud.saveCloudPreset(signedUser.uid, enriched))
        .catch(() => {
        setCloudSyncError(
          "Preset salvo localmente, mas houve uma falha ao enviar para a nuvem."
        );
      });
    }
  }, []);

  const handleDeleteCustomPreset = useCallback((presetId: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== presetId));
    const signedUser = userRef.current;
    if (signedUser?.emailVerified) {
      void loadCloud()
        .then((cloud) => cloud.deleteCloudPreset(signedUser.uid, presetId))
        .catch(() => undefined);
    }
  }, []);

  const saveTrackToCloud = useCallback(
    async (uid: string, track: GeneratedTrack) => {
      const cloud = await loadCloud();
      await cloud.saveCloudTrack(uid, track);
    },
    []
  );

  /** Favoritar e renomear: aplica localmente e replica na nuvem. */
  const updateTrackMetadata = useCallback(
    (trackId: string, patch: { title?: string; isFavorite?: boolean }) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target) return;
      setTracks((prev) =>
        prev.map((item) =>
          item.id === trackId ? { ...item, ...patch } : item
        )
      );

      const signedUser = userRef.current;
      if (!signedUser?.emailVerified) return;
      void loadCloud()
        .then((cloud) =>
          cloud.updateCloudTrackMetadata(signedUser.uid, target, patch)
        )
        .catch(() => {
          setCloudSyncError(
            "Alteração salva no navegador, mas houve erro ao sincronizar na nuvem."
          );
        });
    },
    [setTracks, tracksRef]
  );

  const handleToggleFavorite = useCallback(
    (trackId: string) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (target) {
        updateTrackMetadata(trackId, { isFavorite: !target.isFavorite });
      }
    },
    [tracksRef, updateTrackMetadata]
  );

  const handleRenameTrack = useCallback(
    (trackId: string, nextTitle: string) => {
      const title = nextTitle.trim().slice(0, 80);
      if (title) updateTrackMetadata(trackId, { title });
    },
    [updateTrackMetadata]
  );

  const deleteTrackFromCloud = useCallback(async (trackId: string) => {
    const signedUser = userRef.current;
    if (!signedUser?.emailVerified) return;
    const cloud = await loadCloud();
    await cloud.deleteCloudTrack(signedUser.uid, trackId);
  }, []);

  const handleDismissCloudError = useCallback(() => {
    setCloudSyncError(null);
  }, []);

  return {
    user,
    userRef,
    authReady,
    isSyncingCloud,
    cloudSyncError,
    setCloudSyncError,
    handleDismissCloudError,
    handleSignInGoogle,
    handleSignOutGoogle,
    handleSyncCloudNow,
    handleSaveCustomPreset,
    handleDeleteCustomPreset,
    saveTrackToCloud,
    deleteTrackFromCloud,
    handleToggleFavorite,
    handleRenameTrack,
  };
}

export type CloudLibrary = ReturnType<typeof useCloudLibrary>;
