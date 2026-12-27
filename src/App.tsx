import { useEffect, useMemo, useState } from 'react';
import { DioramaScene } from './components/DioramaScene';
import { Hud } from './components/Hud';
import {
  computeSunEnvironment,
  fetchSkinWeather,
  getFallbackWeather,
} from './engine/environment';
import { syncRoutineToSkin } from './engine/scheduler';
import { useSimStore } from './engine/simStore';
import { getSkinById } from './skins';

export function App() {
  const activeSkinId = useSimStore((s) => s.activeSkinId);
  const timeMode = useSimStore((s) => s.timeMode);
  const scrubHour = useSimStore((s) => s.scrubHour);
  const residentState = useSimStore((s) => s.residentState);
  const targetSlot = useSimStore((s) => s.targetSlot);
  const weatherBySkin = useSimStore((s) => s.weatherBySkin);
  const setWeather = useSimStore((s) => s.setWeather);
  const tickSimulation = useSimStore((s) => s.tickSimulation);

  const skin = useMemo(() => getSkinById(activeSkinId), [activeSkinId]);
  const [now, setNow] = useState<Date>(() => new Date());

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

  // Real-time simulation & routine heartbeat (every 1 second)
  useEffect(() => {
    syncRoutineToSkin(skin.geo, skin.flavor, new Date());
    let lastTickMs = Date.now();

    const timer = window.setInterval(() => {
      const currentMs = Date.now();
      const elapsedMinutes = (currentMs - lastTickMs) / 60000;
      lastTickMs = currentMs;

      const tickDate = new Date(currentMs);
      setNow(tickDate);
      syncRoutineToSkin(skin.geo, skin.flavor, tickDate);
      tickSimulation(elapsedMinutes);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [skin, tickSimulation]);

  // Re-sync immediately when timeMode or scrubHour changes
  useEffect(() => {
    syncRoutineToSkin(skin.geo, skin.flavor, new Date());
  }, [skin, timeMode, scrubHour]);

  const weather =
    weatherBySkin[skin.id] ?? getFallbackWeather(skin.id, skin.geo);

  const env = useMemo(
    () => computeSunEnvironment(skin.geo, timeMode, scrubHour, weather, now),
    [skin.geo, timeMode, scrubHour, weather, now],
  );

  return (
    <main style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <DioramaScene
        skin={skin}
        env={env}
        weather={weather}
        residentState={residentState}
        targetSlot={targetSlot}
      />
      <Hud skin={skin} env={env} weather={weather} />
    </main>
  );
}

export default App;
