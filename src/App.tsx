import { useEffect, useMemo } from 'react';
import { ambientAudio } from './audio/ambientAudio';
import { DioramaScene } from './components/DioramaScene';
import { Hud } from './components/Hud';
import {
  computeSunEnvironment,
  fetchSkinWeather,
  getFallbackWeather,
} from './engine/environment';
import { useSimStore } from './engine/simStore';
import { getSkinById } from './skins';

export function App() {
  const activeSkinId = useSimStore((s) => s.activeSkinId);
  const timeMode = useSimStore((s) => s.timeMode);
  const scrubHour = useSimStore((s) => s.scrubHour);
  const ecoMode = useSimStore((s) => s.ecoMode);
  const followTarget = useSimStore((s) => s.followTarget);
  const snapshot = useSimStore((s) => s.snapshot);
  const hydrated = useSimStore((s) => s.hydrated);
  const weatherBySkin = useSimStore((s) => s.weatherBySkin);

  const hydrate = useSimStore((s) => s.hydrate);
  const step = useSimStore((s) => s.step);
  const catchUp = useSimStore((s) => s.catchUp);
  const flushPersistence = useSimStore((s) => s.flushPersistence);
  const setWeather = useSimStore((s) => s.setWeather);

  const skin = useMemo(() => getSkinById(activeSkinId), [activeSkinId]);
  const weather =
    weatherBySkin[skin.id] ?? getFallbackWeather(skin.id, skin.geo);

  const simParams = useMemo(
    () => ({
      geo: skin.geo,
      flavorMap: skin.flavor,
      outdoorFlavorMap: skin.outdoorFlavor,
      layout: skin.worldLayout,
      weather,
    }),
    [skin, weather],
  );

  // Hydrate persisted snapshot & catch up on initial mount
  useEffect(() => {
    if (!hydrated) {
      hydrate(simParams, Date.now());
    }
  }, [hydrated, hydrate, simParams]);

  // Fetch & refresh Open-Meteo weather every 30 minutes per active skin
  useEffect(() => {
    let cancelled = false;
    const loadWeather = async () => {
      const data = await fetchSkinWeather(skin.id, skin.geo);
      if (!cancelled) {
        setWeather(skin.id, data);
      }
    };
    void loadWeather();
    const interval = window.setInterval(loadWeather, 30 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [skin, setWeather]);

  // Real-time canonical simulation tick (1s) + visibilitychange catch-up + pagehide flush
  useEffect(() => {
    let lastTickMs = Date.now();

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const nowMs = Date.now();
      const elapsedMinutes = Math.max(0, (nowMs - lastTickMs) / 60_000);
      lastTickMs = nowMs;
      step(elapsedMinutes, simParams);
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPersistence();
      } else if (document.visibilityState === 'visible') {
        const wakeMs = Date.now();
        lastTickMs = wakeMs;
        catchUp(wakeMs, simParams);
      }
    };

    const handlePageHide = () => {
      flushPersistence();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [simParams, step, catchUp, flushPersistence]);

  // Canonical simulation timestamp is used for LIVE lighting; scrubHour only previews lighting
  const env = useMemo(
    () =>
      computeSunEnvironment(
        skin.geo,
        timeMode,
        scrubHour,
        weather,
        new Date(snapshot.canonicalTimeMs),
      ),
    [skin.geo, timeMode, scrubHour, weather, snapshot.canonicalTimeMs],
  );

  // Sync procedural Web Audio bed with active skin, weather, night factor & resident state
  useEffect(() => {
    ambientAudio.update({
      skinId: skin.id,
      isRaining: weather.isRaining,
      nightFactor: env.nightFactor,
      residentState: snapshot.resident.state,
    });
  }, [skin.id, weather.isRaining, env.nightFactor, snapshot.resident.state]);

  return (
    <main style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <DioramaScene
        skin={skin}
        env={env}
        weather={weather}
        residentState={snapshot.resident.state}
        targetAnchorId={snapshot.resident.targetAnchorId}
        petState={snapshot.pet.state}
        petTargetAnchorId={snapshot.pet.targetAnchorId}
        petTargetOffset={snapshot.pet.targetOffset}
        ecoMode={ecoMode}
        followTarget={followTarget}
      />
      <Hud skin={skin} env={env} weather={weather} />
    </main>
  );
}

export default App;
