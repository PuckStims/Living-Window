import React, { useState } from 'react';
import {
  Cloud,
  CloudRain,
  CloudSnow,
  Clock,
  Coffee,
  Eye,
  Flame,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Tv,
  BookOpen,
} from 'lucide-react';
import { formatHourFloat } from '../engine/environment';
import { formatResidentStatus, nudgeNextActivity, STATE_SLOT_MAP, pickFlavorLine } from '../engine/scheduler';
import { useSimStore } from '../engine/simStore';
import type { ResidentState, SunEnvironment, WeatherData } from '../engine/types';
import { HOME_SKINS } from '../skins';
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

function WeatherIcon({
  weather,
  nightFactor,
}: {
  weather: WeatherData;
  nightFactor: number;
}) {
  if (weather.isRaining) return <CloudRain size={15} className="icon-sky" />;
  if (weather.isSnowing) return <CloudSnow size={15} className="icon-snow" />;
  if (weather.cloudCover > 55) return <Cloud size={15} />;
  if (nightFactor > 0.55) return <Moon size={15} />;
  return <Sun size={15} />;
}

export const Hud: React.FC<HudProps> = ({ skin, env, weather }) => {
  const activeSkinId = useSimStore((s) => s.activeSkinId);
  const timeMode = useSimStore((s) => s.timeMode);
  const scrubHour = useSimStore((s) => s.scrubHour);
  const residentState = useSimStore((s) => s.residentState);
  const tvSession = useSimStore((s) => s.tvSession);
  const readingSession = useSimStore((s) => s.readingSession);
  const flavorText = useSimStore((s) => s.flavorText);

  const setSkinId = useSimStore((s) => s.setSkinId);
  const setTimeMode = useSimStore((s) => s.setTimeMode);
  const setScrubHour = useSimStore((s) => s.setScrubHour);
  const transitionActivity = useSimStore((s) => s.transitionActivity);

  const [timePeekOpen, setTimePeekOpen] = useState(false);

  // Recompute status readout whenever store slices update
  void residentState;
  void tvSession;
  void readingSession;
  void flavorText;
  const status = formatResidentStatus();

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

  const handleNudgeCycle = () => {
    nudgeNextActivity(skin.flavor);
  };

  const handleQuickActivity = (state: ResidentState) => {
    transitionActivity(
      state,
      STATE_SLOT_MAP[state],
      pickFlavorLine(skin.flavor, state),
      2 * 60 * 1000,
    );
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
      {/* Top Row: Top-left Skin Switcher + Clock + Weather */}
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
          {/* Skin Switcher Pills */}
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
                  onClick={() => setSkinId(item.id)}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    padding: '6px 11px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    fontWeight: active ? 600 : 500,
                    letterSpacing: '0.01em',
                    color: active ? '#18141c' : 'rgba(245, 240, 232, 0.78)',
                    background: active
                      ? '#f3d299'
                      : 'transparent',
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

          {/* Location Clock & Open-Meteo Weather */}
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
                  Peek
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

      {/* Bottom Row: Status Pill (Left) + Time Peek & Nudge Controls (Right) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        {/* Bottom-Left Live Activity Status Pill */}
        <div
          style={{
            ...glassPillStyle,
            pointerEvents: 'auto',
            padding: '11px 16px',
            maxWidth: 390,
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
            <span>{status.headline}</span>
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 12,
              color: 'rgba(245, 240, 232, 0.68)',
              lineHeight: 1.35,
            }}
          >
            {status.subline}
          </div>
        </div>

        {/* Bottom-Right Discreet Controls */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 8,
            pointerEvents: 'auto',
          }}
        >
          {/* Time Peek 24h Scrubber Tray */}
          {timePeekOpen && (
            <div
              style={{
                ...glassPillStyle,
                padding: '11px 14px',
                width: 285,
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
            </div>
          )}

          {/* Main Discreet Action Bar */}
          <div
            style={{
              ...glassPillStyle,
              padding: '7px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            {/* Quick Activity Chips */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              {QUICK_ACTIVITIES.map(({ state, label, icon: Icon }) => {
                const active = residentState === state;
                return (
                  <button
                    key={state}
                    type="button"
                    onClick={() => handleQuickActivity(state)}
                    style={{
                      border: 'none',
                      cursor: 'pointer',
                      padding: '5px 8px',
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
                    title={`Switch resident to ${label}`}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                width: 1,
                height: 18,
                background: 'rgba(255, 255, 255, 0.14)',
              }}
            />

            <button
              type="button"
              onClick={handleNudgeCycle}
              style={{
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#f5f0e8',
                borderRadius: 9,
                padding: '6px 10px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
              title="Cycle to the next cozy activity"
            >
              <Sparkles size={13} />
              Nudge Activity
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
                padding: '6px 10px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Clock size={13} />
              Time Peek
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
