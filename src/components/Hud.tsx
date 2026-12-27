import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Brain,
  Cat,
  Clock,
  Cloud,
  CloudRain,
  CloudSnow,
  Coffee,
  Eye,
  Flame,
  Leaf,
  LocateFixed,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ambientAudio } from '../audio/ambientAudio';
import { formatHourFloat, getLocalHourFloat } from '../engine/environment';
import { formatPetStatus, formatResidentStatus } from '../engine/scheduler';
import { useSimStore } from '../engine/simStore';
import type {
  FollowTarget,
  PetState,
  ResidentState,
  SunEnvironment,
  WeatherData,
} from '../engine/types';
import { getSkinById, HOME_SKINS } from '../skins';
import type { HomeSkin } from '../skins/types';

interface HudProps {
  skin: HomeSkin;
  env: SunEnvironment;
  weather: WeatherData;
}

const QUICK_ACTIVITIES: Array<{
  state: ResidentState;
  label: string;
  icon: React.FC<{ size?: number }>;
}> = [
  { state: 'READ', label: 'Read', icon: BookOpen },
  { state: 'WATCH_TV', label: 'Watch TV', icon: Tv },
  { state: 'COOK', label: 'Cook', icon: Flame },
  { state: 'BREW_DRINK', label: 'Brew', icon: Coffee },
  { state: 'WINDOW_GAZE', label: 'Gaze', icon: Eye },
];

const STATE_LABELS: Record<ResidentState, string> = {
  SLEEP: 'Sleep',
  BREW_DRINK: 'Brew Drink',
  COOK: 'Cook',
  EAT: 'Eat',
  READ: 'Read',
  WATCH_TV: 'Watch TV',
  STRETCH: 'Stretch',
  WINDOW_GAZE: 'Window Gaze',
};

const PET_STATE_LABELS: Record<PetState, string> = {
  NAP_HEARTH: 'Nap Hearth',
  NAP_SUNBEAM: 'Nap Sunbeam',
  KITCHEN_SUPERVISE: 'Supervise Kitchen',
  FOLLOW_RESIDENT: 'Follow Elliot',
  WINDOW_WATCH: 'Window Watch',
  GROOM_STRETCH: 'Groom & Stretch',
};

const FOLLOW_LABELS: Record<FollowTarget, string> = {
  none: 'Follow: Off',
  resident: 'Follow: Elliot',
  pet: 'Follow: Sophia',
};

function WeatherIcon({
  weather,
  nightFactor,
}: {
  weather: WeatherData;
  nightFactor: number;
}) {
  if (weather.isRaining) return <CloudRain size={15} />;
  if (weather.isSnowing) return <CloudSnow size={15} />;
  if (weather.cloudCover > 55) return <Cloud size={15} />;
  if (nightFactor > 0.55) return <Moon size={15} />;
  return <Sun size={15} />;
}

export const Hud: React.FC<HudProps> = ({ skin, env, weather }) => {
  const activeSkinId = useSimStore((s) => s.activeSkinId);
  const timeMode = useSimStore((s) => s.timeMode);
  const scrubHour = useSimStore((s) => s.scrubHour);
  const ecoMode = useSimStore((s) => s.ecoMode);
  const followTarget = useSimStore((s) => s.followTarget);
  const snapshot = useSimStore((s) => s.snapshot);

  const setSkinId = useSimStore((s) => s.setSkinId);
  const setTimeMode = useSimStore((s) => s.setTimeMode);
  const setScrubHour = useSimStore((s) => s.setScrubHour);
  const toggleEcoMode = useSimStore((s) => s.toggleEcoMode);
  const cycleFollowTarget = useSimStore((s) => s.cycleFollowTarget);
  const nudgeNext = useSimStore((s) => s.nudgeNext);
  const nudgeToState = useSimStore((s) => s.nudgeToState);

  const [timePeekOpen, setTimePeekOpen] = useState(false);
  const [mindOpen, setMindOpen] = useState(false);
  const [mindAgent, setMindAgent] = useState<'elliot' | 'sophia'>('elliot');
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.45);

  const currentRoomName =
    skin.worldLayout.rooms.find(
      (r) => r.id === snapshot.resident.currentRoomId,
    )?.name ??
    skin.worldLayout.rooms[0]?.name ??
    '';

  const petRoomName =
    skin.worldLayout.rooms.find((r) => r.id === snapshot.pet.currentRoomId)
      ?.name ?? '';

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

  const elliotStatus = formatResidentStatus({
    residentName: snapshot.residentName,
    residentState: snapshot.resident.state,
    flavorText: snapshot.resident.flavorText,
    tvSession: snapshot.tvSession,
    readingSession: snapshot.readingSession,
  });

  const sophiaLine = formatPetStatus({
    petName: snapshot.pet.name,
    petState: snapshot.pet.state,
    flavorText: snapshot.pet.flavorText,
    roomName: petRoomName,
  });

  const handleToggleTimePeek = () => {
    if (!timePeekOpen) {
      setScrubHour(env.localHourFloat);
      setTimeMode('SCRUB');
      setTimePeekOpen(true);
    } else {
      setTimeMode('LIVE');
      setTimePeekOpen(false);
    }
  };

  const handleReturnToLive = () => {
    setTimeMode('LIVE');
    setTimePeekOpen(false);
  };

  const handleSwitchSkin = (nextId: string) => {
    const nextSkin = getSkinById(nextId);
    setSkinId(nextId, {
      geo: nextSkin.geo,
      flavorMap: nextSkin.flavor,
      outdoorFlavorMap: nextSkin.outdoorFlavor,
      layout: nextSkin.worldLayout,
    });
  };

  const handleNudgeCycle = () => {
    nudgeNext(Date.now(), simParams);
  };

  const handleQuickActivity = (state: ResidentState) => {
    nudgeToState(state, Date.now(), simParams);
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    void ambientAudio.setEnabled(next);
    if (next) {
      ambientAudio.setVolume(audioVolume);
      ambientAudio.update({
        skinId: skin.id,
        isRaining: weather.isRaining,
        nightFactor: env.nightFactor,
        residentState: snapshot.resident.state,
      });
    }
  };

  const handleVolumeChange = (val: number) => {
    setAudioVolume(val);
    ambientAudio.setVolume(val);
  };

  const glassPillStyle: React.CSSProperties = {
    background: 'rgba(15, 18, 28, 0.58)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.28)',
    borderRadius: 16,
    color: '#f5f0e8',
  };

  const elliotNeeds = [
    { label: 'Energy', value: snapshot.resident.needs.energy, color: '#8fd3a8' },
    { label: 'Hunger', value: snapshot.resident.needs.hunger, color: '#f3b76e' },
    { label: 'Comfort', value: snapshot.resident.needs.comfort, color: '#8dbbe8' },
    { label: 'Leisure', value: snapshot.resident.needs.leisure, color: '#d7a5e8' },
  ];

  const sophiaNeeds = [
    { label: 'Energy', value: snapshot.pet.needs.energy, color: '#8fd3a8' },
    { label: 'Hunger', value: snapshot.pet.needs.hunger, color: '#f3b76e' },
    { label: 'Curiosity', value: snapshot.pet.needs.curiosity, color: '#f2b632' },
    { label: 'Coziness', value: snapshot.pet.needs.coziness, color: '#d7a5e8' },
  ];

  const activeNeeds = mindAgent === 'elliot' ? elliotNeeds : sophiaNeeds;
  const activeDecision =
    mindAgent === 'elliot'
      ? snapshot.resident.lastDecision
      : snapshot.pet.lastDecision;
  const activeEvents =
    mindAgent === 'elliot'
      ? snapshot.recentEvents
      : snapshot.pet.recentEvents;

  const formatStateLabel = (s: string) =>
    mindAgent === 'elliot'
      ? STATE_LABELS[s as ResidentState] ?? s
      : PET_STATE_LABELS[s as PetState] ?? s;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        zIndex: 10,
      }}
    >
      {/* Top Row: Skin Switcher + Room Badge + Clock + Weather */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            ...glassPillStyle,
            pointerEvents: 'auto',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(255, 255, 255, 0.06)',
              padding: 3,
              borderRadius: 11,
            }}
          >
            {HOME_SKINS.map((item) => {
              const active = item.id === activeSkinId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchSkin(item.id)}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    padding: '6px 11px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    fontWeight: active ? 600 : 500,
                    letterSpacing: '0.01em',
                    color: active ? '#18141c' : 'rgba(245, 240, 232, 0.78)',
                    background: active ? '#f3d299' : 'transparent',
                    transition: 'all 0.18s ease',
                  }}
                >
                  {item.name}
                </button>
              );
            })}
          </div>

          <div
            style={{
              width: 1,
              height: 20,
              background: 'rgba(255, 255, 255, 0.14)',
            }}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12.5,
              color: 'rgba(245, 240, 232, 0.9)',
            }}
          >
            <span style={{ opacity: 0.72 }}>{skin.locationLabel}</span>
            {currentRoomName && (
              <span
                style={{
                  fontSize: 11,
                  padding: '2px 7px',
                  borderRadius: 7,
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: 'rgba(245, 240, 232, 0.85)',
                }}
              >
                {currentRoomName}
              </span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontVariantNumeric: 'tabular-nums',
                fontWeight: 600,
                color: timeMode === 'SCRUB' ? '#f6c978' : '#f5f0e8',
              }}
            >
              <Clock size={13} />
              {env.formattedTime}
              {timeMode === 'SCRUB' && (
                <span
                  style={{
                    fontSize: 10,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    background: 'rgba(246, 201, 120, 0.18)',
                    color: '#f6c978',
                    padding: '1px 5px',
                    borderRadius: 5,
                  }}
                >
                  Preview
                </span>
              )}
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 8px',
                borderRadius: 9,
                background: 'rgba(255, 255, 255, 0.07)',
              }}
              title={
                weather.isFallback
                  ? 'Estimated mild local weather'
                  : 'Live weather via Open-Meteo'
              }
            >
              <WeatherIcon weather={weather} nightFactor={env.nightFactor} />
              <span style={{ fontWeight: 600 }}>{weather.temperatureF}°F</span>
              <span style={{ opacity: 0.72 }}>{weather.condition}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Named Dual Status Pill (Left) + Drawers & Controls (Right) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        {/* Bottom-Left Named Status Pill (Elliot + Sophia) */}
        <div
          style={{
            ...glassPillStyle,
            pointerEvents: 'auto',
            padding: '11px 16px',
            maxWidth: 440,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13.5,
              fontWeight: 600,
              color: '#faf5ec',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: env.lampsOn ? '#f6b865' : '#8fd3a8',
                boxShadow: env.lampsOn
                  ? '0 0 8px rgba(246, 184, 101, 0.75)'
                  : '0 0 8px rgba(143, 211, 168, 0.6)',
                flexShrink: 0,
              }}
            />
            <span>{elliotStatus.headline}</span>
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 12,
              color: 'rgba(245, 240, 232, 0.68)',
              lineHeight: 1.35,
            }}
          >
            {elliotStatus.subline}
          </div>

          <div
            style={{
              marginTop: 8,
              paddingTop: 7,
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 11.5,
              color: 'rgba(243, 210, 153, 0.88)',
            }}
          >
            <Cat size={13} style={{ flexShrink: 0, color: '#f2b632' }} />
            <span>{sophiaLine}</span>
          </div>
        </div>

        {/* Bottom-Right Drawers + Discreet Two-Tier Controls */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 8,
            pointerEvents: 'auto',
            maxWidth: 'calc(100vw - 40px)',
          }}
        >
          {/* Collapsible Mind / Provenance Drawer with Elliot | Sophia toggle */}
          {mindOpen && (
            <div
              style={{
                ...glassPillStyle,
                padding: '12px 14px',
                width: 332,
                maxWidth: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontSize: 11.5,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontWeight: 600,
                    color: '#c9d7f8',
                  }}
                >
                  <Brain size={13} />
                  Mind & Provenance
                </span>

                <div
                  style={{
                    display: 'inline-flex',
                    background: 'rgba(255, 255, 255, 0.07)',
                    padding: 2,
                    borderRadius: 8,
                    gap: 2,
                  }}
                >
                  {(['elliot', 'sophia'] as const).map((who) => {
                    const active = mindAgent === who;
                    return (
                      <button
                        key={who}
                        type="button"
                        onClick={() => setMindAgent(who)}
                        style={{
                          border: 'none',
                          cursor: 'pointer',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: active ? 600 : 500,
                          color: active ? '#18141c' : 'rgba(245, 240, 232, 0.78)',
                          background: active ? '#c9d7f8' : 'transparent',
                        }}
                      >
                        {who === 'elliot' ? 'Elliot' : 'Sophia'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Soft Needs Bars */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {activeNeeds.map((n) => (
                  <div key={n.label}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 10.5,
                        opacity: 0.82,
                        marginBottom: 3,
                      }}
                    >
                      <span>{n.label}</span>
                      <span>{Math.round(n.value)}%</span>
                    </div>
                    <div
                      style={{
                        height: 4,
                        borderRadius: 99,
                        background: 'rgba(255, 255, 255, 0.1)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(n.value)}%`,
                          height: '100%',
                          background: n.color,
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Decision Provenance */}
              {activeDecision ? (
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: 10,
                    padding: '8px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#f3d299' }}>
                    Why now: {activeDecision.reason}
                  </div>
                  {activeDecision.firedRules.length > 0 && (
                    <div style={{ fontSize: 10.5, opacity: 0.72 }}>
                      Rules: {activeDecision.firedRules.join(', ')}
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      flexWrap: 'wrap',
                      marginTop: 2,
                    }}
                  >
                    {activeDecision.topCandidates.map((c) => (
                      <span
                        key={c.state}
                        style={{
                          fontSize: 10,
                          padding: '2px 6px',
                          borderRadius: 6,
                          background: 'rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        {formatStateLabel(c.state)} {c.score.toFixed(2)}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 11, opacity: 0.65 }}>
                  Settled into initial routine window.
                </div>
              )}

              {/* Recent Life Events */}
              {activeEvents.length > 0 && (
                <div
                  style={{
                    maxHeight: 110,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    paddingTop: 6,
                  }}
                >
                  {activeEvents.slice(0, 6).map((ev, idx) => {
                    const localClock = formatHourFloat(
                      getLocalHourFloat(new Date(ev.timestampMs), skin.geo.timezone),
                    );
                    return (
                      <div
                        key={`${ev.timestampMs}-${idx}`}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: 10.5,
                          opacity: 0.78,
                        }}
                      >
                        <span>
                          {formatStateLabel(ev.fromState)} →{' '}
                          {formatStateLabel(ev.toState)}
                        </span>
                        <span style={{ opacity: 0.65, fontVariantNumeric: 'tabular-nums' }}>
                          {localClock}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Time Peek 24h Scrubber Tray */}
          {timePeekOpen && (
            <div
              style={{
                ...glassPillStyle,
                padding: '11px 14px',
                width: 300,
                maxWidth: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    color: '#f6c978',
                    fontWeight: 600,
                  }}
                >
                  <Sunrise size={13} />
                  Time Peek · {formatHourFloat(scrubHour)}
                </span>
                <button
                  type="button"
                  onClick={handleReturnToLive}
                  style={{
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#f5f0e8',
                    borderRadius: 7,
                    padding: '3px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <RotateCcw size={11} />
                  Return to Live
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={23.95}
                step={0.05}
                value={scrubHour}
                onChange={(e) => {
                  setTimeMode('SCRUB');
                  setScrubHour(Number.parseFloat(e.target.value));
                }}
                className="windowpane-slider"
                aria-label="Scrub local hour"
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 10.5,
                  opacity: 0.6,
                }}
              >
                <span>12 AM</span>
                <span>6 AM</span>
                <span>12 PM</span>
                <span>6 PM</span>
                <span>12 AM</span>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'rgba(246, 201, 120, 0.85)',
                  letterSpacing: '0.01em',
                }}
              >
                Lighting Preview · Live life continues
              </div>
            </div>
          )}

          {/* Quick Activity Chips Row */}
          <div
            style={{
              ...glassPillStyle,
              padding: '4px 7px',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              maxWidth: '100%',
            }}
          >
            {QUICK_ACTIVITIES.map(({ state, label, icon: Icon }) => {
              const active = snapshot.resident.state === state;
              return (
                <button
                  key={state}
                  type="button"
                  onClick={() => handleQuickActivity(state)}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: active ? 600 : 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: active
                      ? 'rgba(243, 210, 153, 0.22)'
                      : 'transparent',
                    color: active
                      ? '#f6d59a'
                      : 'rgba(245, 240, 232, 0.72)',
                    transition: 'all 0.15s ease',
                  }}
                  title={`Switch Elliot to ${label}`}
                >
                  <Icon size={12} />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Primary Compact Control Bar */}
          <div
            style={{
              ...glassPillStyle,
              padding: '6px 9px',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              maxWidth: '100%',
            }}
          >
            <button
              type="button"
              onClick={handleNudgeCycle}
              style={{
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#f5f0e8',
                borderRadius: 9,
                padding: '5px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
              title="Cycle Elliot to the next cozy activity"
            >
              <Sparkles size={12} />
              Nudge
            </button>

            <button
              type="button"
              onClick={handleToggleTimePeek}
              style={{
                border: timePeekOpen
                  ? '1px solid rgba(246, 201, 120, 0.45)'
                  : '1px solid rgba(255, 255, 255, 0.14)',
                background: timePeekOpen
                  ? 'rgba(246, 201, 120, 0.18)'
                  : 'rgba(255, 255, 255, 0.08)',
                color: timePeekOpen ? '#f6c978' : '#f5f0e8',
                borderRadius: 9,
                padding: '5px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Clock size={12} />
              Time Peek
            </button>

            <button
              type="button"
              onClick={() => setMindOpen((v) => !v)}
              style={{
                border: mindOpen
                  ? '1px solid rgba(168, 194, 248, 0.45)'
                  : '1px solid rgba(255, 255, 255, 0.14)',
                background: mindOpen
                  ? 'rgba(168, 194, 248, 0.18)'
                  : 'rgba(255, 255, 255, 0.08)',
                color: mindOpen ? '#c9d7f8' : 'rgba(245, 240, 232, 0.85)',
                borderRadius: 9,
                padding: '5px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="Inspect soft needs, decision provenance & recent life events"
            >
              <Brain size={12} />
              Mind
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <button
                type="button"
                onClick={handleToggleAudio}
                style={{
                  border: audioEnabled
                    ? '1px solid rgba(243, 210, 153, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                  background: audioEnabled
                    ? 'rgba(243, 210, 153, 0.18)'
                    : 'rgba(255, 255, 255, 0.08)',
                  color: audioEnabled ? '#f6d59a' : 'rgba(245, 240, 232, 0.85)',
                  borderRadius: 9,
                  padding: '5px 8px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
                title={audioEnabled ? 'Mute ambient soundscape' : 'Enable ambient soundscape'}
              >
                {audioEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
              </button>
              {audioEnabled && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioVolume}
                  onChange={(e) => handleVolumeChange(Number.parseFloat(e.target.value))}
                  className="windowpane-slider"
                  style={{ width: 56 }}
                  aria-label="Ambient audio volume"
                />
              )}
            </div>

            <button
              type="button"
              onClick={cycleFollowTarget}
              style={{
                border:
                  followTarget !== 'none'
                    ? '1px solid rgba(141, 187, 232, 0.5)'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                background:
                  followTarget !== 'none'
                    ? 'rgba(141, 187, 232, 0.18)'
                    : 'rgba(255, 255, 255, 0.08)',
                color:
                  followTarget !== 'none'
                    ? '#b3d7f7'
                    : 'rgba(245, 240, 232, 0.85)',
                borderRadius: 9,
                padding: '5px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="Cycle Follow Camera: Off -> Elliot -> Sophia"
            >
              <LocateFixed size={12} />
              {FOLLOW_LABELS[followTarget]}
            </button>

            <button
              type="button"
              onClick={toggleEcoMode}
              style={{
                border: ecoMode
                  ? '1px solid rgba(143, 211, 168, 0.48)'
                  : '1px solid rgba(255, 255, 255, 0.14)',
                background: ecoMode
                  ? 'rgba(143, 211, 168, 0.18)'
                  : 'rgba(255, 255, 255, 0.08)',
                color: ecoMode ? '#9be0b5' : 'rgba(245, 240, 232, 0.85)',
                borderRadius: 9,
                padding: '5px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="Cap rendering to ~30 FPS and 1x DPR for low-power second-monitor viewing"
            >
              <Leaf size={12} />
              Eco
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
