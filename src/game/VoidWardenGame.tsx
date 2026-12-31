'use dom';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeHeroStats, DEFAULT_PROFILE, ITEMS, RARITY_COLORS } from '../data/items';
import type {
  GearItem,
  HapticKind,
  HudSnapshot,
  ItemSlot,
  PlayerProfile,
  SkillId,
} from '../types/game';
import { VoidWardenEngine } from './engine';

interface VoidWardenGameProps {
  dom?: import('expo/dom').DOMProps;
  initialProfile: PlayerProfile;
  safeTop: number;
  safeBottom: number;
  onHaptic: (kind: HapticKind) => Promise<void>;
  onSaveProfile: (profile: PlayerProfile) => Promise<void>;
}

function SkillIcon({ id }: { id: SkillId }) {
  if (id === 'volley') {
    return (
      <svg viewBox="0 0 36 36" width="28" height="28">
        <path d="M7 29 L27 9 M27 9 L20 9 M27 9 L27 16" stroke="#38f6ff" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M4 21 L22 5" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        <path d="M15 32 L31 14" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }
  if (id === 'frost') {
    return (
      <svg viewBox="0 0 36 36" width="28" height="28">
        <polygon points="18,4 23,18 18,32 13,18" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
        <polygon points="10,13 15,24 8,30 6,21" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.2" />
        <polygon points="26,13 30,21 28,30 21,24" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === 'nova') {
    return (
      <svg viewBox="0 0 36 36" width="28" height="28">
        <circle cx="18" cy="18" r="11" fill="none" stroke="#c084fc" strokeWidth="2.4" strokeDasharray="5 3" />
        <circle cx="18" cy="18" r="6" fill="#7c3aed" stroke="#38f6ff" strokeWidth="2" />
        <circle cx="18" cy="18" r="2.5" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'dash') {
    return (
      <svg viewBox="0 0 36 36" width="28" height="28">
        <path d="M6 24 C12 18 18 14 29 10 L24 20 L31 20 L14 30 L18 21 Z" fill="#2dd4bf" stroke="#ccfbf1" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" width="28" height="28">
      <path d="M14 7 H22 V12 L27 21 C28 26 24 30 18 30 C12 30 8 26 9 21 L14 12 Z" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.8" />
      <rect x="13" y="5" width="10" height="3" rx="1" fill="#fbbf24" />
      <circle cx="15" cy="21" r="2.2" fill="#fecaca" opacity="0.7" />
    </svg>
  );
}

function ItemGlyph({ item }: { item: GearItem }) {
  const accent = item.visual.glowColor;
  const base = item.visual.primaryColor;
  if (item.slot === 'weapon') {
    return (
      <svg viewBox="0 0 40 40" width="32" height="32">
        <path d="M11 31 Q29 24 29 9" fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
        <line x1="11" y1="31" x2="29" y2="9" stroke="#e2e8f0" strokeWidth="1.3" opacity="0.75" />
        <line x1="9" y1="11" x2="31" y2="30" stroke={base} strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="33,32 25,29 29,24" fill={accent} />
      </svg>
    );
  }
  if (item.slot === 'armor') {
    return (
      <svg viewBox="0 0 40 40" width="32" height="32">
        <path d="M9 12 L15 8 L20 12 L25 8 L31 12 L28 31 L20 35 L12 31 Z" fill={base} stroke={accent} strokeWidth="2" />
        <polygon points="20,15 24,21 20,27 16,21" fill={accent} />
      </svg>
    );
  }
  if (item.slot === 'relic') {
    return (
      <svg viewBox="0 0 40 40" width="32" height="32">
        <polygon points="20,5 31,18 20,35 9,18" fill={base} stroke={accent} strokeWidth="2.2" />
        <polygon points="20,11 25,18 20,27 15,18" fill={accent} opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" width="32" height="32">
      <circle cx="20" cy="20" r="10" fill={base} stroke={accent} strokeWidth="2.2" />
      <path d="M6 17 Q11 10 15 17 M34 17 Q29 10 25 17" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="17" cy="19" r="2" fill="#fff" />
      <circle cx="23" cy="19" r="2" fill="#fff" />
    </svg>
  );
}

const SLOT_TABS: { id: ItemSlot; label: string }[] = [
  { id: 'weapon', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'relic', label: 'Relics' },
  { id: 'familiar', label: 'Pets' },
];

export default function VoidWardenGame({
  initialProfile,
  safeTop,
  safeBottom,
  onHaptic,
  onSaveProfile,
}: VoidWardenGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VoidWardenEngine | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const [profile, setProfile] = useState<PlayerProfile>(initialProfile || DEFAULT_PROFILE);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [invTab, setInvTab] = useState<ItemSlot>('weapon');
  const [selectedItemId, setSelectedItemId] = useState<string>(
    (initialProfile || DEFAULT_PROFILE).equipped.weapon
  );
  const [joyVisual, setJoyVisual] = useState<{
    active: boolean;
    originX: number;
    originY: number;
    knobX: number;
    knobY: number;
  }>({ active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 });

  const joyPointerId = useRef<number | null>(null);
  const showcaseDragId = useRef<number | null>(null);
  const showcaseLastX = useRef<number>(0);

  // Mount Three.js WebGL2 Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new VoidWardenEngine(canvas, initialProfile || DEFAULT_PROFILE, {
      onHudUpdate: (snap) => setHud(snap),
      onProfileChange: (nextProfile) => {
        setProfile(nextProfile);
        void onSaveProfile(nextProfile);
      },
      onHaptic: (kind) => {
        void onHaptic(kind);
      },
    });
    engineRef.current = engine;

    const handleResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.dispose();
      engineRef.current = null;
    };
    // Mount once with initial profile
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Desktop keyboard controls (WASD / Arrows + 1-4 / Space + I for Inventory)
  useEffect(() => {
    const updateKeyJoy = () => {
      const k = keysRef.current;
      let kx = 0;
      let ky = 0;
      if (k.has('KeyA') || k.has('ArrowLeft')) kx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) kx += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) ky -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) ky += 1;
      const len = Math.hypot(kx, ky);
      if (len > 0) {
        engineRef.current?.setJoystick(kx / len, ky / len);
      } else if (joyPointerId.current === null) {
        engineRef.current?.setJoystick(0, 0);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (e.code === 'Digit1') engineRef.current?.triggerSkill('volley');
      if (e.code === 'Digit2') engineRef.current?.triggerSkill('frost');
      if (e.code === 'Digit3') engineRef.current?.triggerSkill('nova');
      if (e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.triggerSkill('dash');
      }
      if (e.code === 'Digit4') engineRef.current?.triggerSkill('potion');
      if (e.code === 'KeyI') {
        const cur = engineRef.current;
        if (cur && hud) {
          cur.setMode(hud.mode === 'inventory' ? 'playing' : 'inventory');
        }
      }
      updateKeyJoy();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      updateKeyJoy();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [hud]);

  // Floating thumb joystick & showcase rotation pointer handlers
  const handleArenaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hud) return;
    if (hud.mode === 'inventory') {
      showcaseDragId.current = e.pointerId;
      showcaseLastX.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (hud.mode !== 'playing') return;
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyVisual({
      active: true,
      originX: e.clientX,
      originY: e.clientY,
      knobX: 0,
      knobY: 0,
    });
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showcaseDragId.current === e.pointerId) {
      const dx = e.clientX - showcaseLastX.current;
      showcaseLastX.current = e.clientX;
      engineRef.current?.rotateShowcase(dx);
      return;
    }
    if (joyPointerId.current !== e.pointerId) return;
    const maxR = 48;
    const dx = e.clientX - joyVisual.originX;
    const dy = e.clientY - joyVisual.originY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const nx = dist > 0.01 ? (dx / dist) * (clamped / maxR) : 0;
    const ny = dist > 0.01 ? (dy / dist) * (clamped / maxR) : 0;
    engineRef.current?.setJoystick(nx, ny);
    setJoyVisual((prev) => ({
      ...prev,
      knobX: nx * maxR,
      knobY: ny * maxR,
    }));
  };

  const handleArenaPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showcaseDragId.current === e.pointerId) {
      showcaseDragId.current = null;
      return;
    }
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    engineRef.current?.setJoystick(0, 0);
    setJoyVisual((prev) => ({ ...prev, active: false, knobX: 0, knobY: 0 }));
  };

  const stats = useMemo(
    () => computeHeroStats(profile.level, profile.equipped),
    [profile.level, profile.equipped]
  );

  const tabItems = useMemo(() => ITEMS.filter((i) => i.slot === invTab), [invTab]);
  const selectedItem = useMemo(
    () => ITEMS.find((i) => i.id === selectedItemId) || tabItems[0],
    [selectedItemId, tabItems]
  );

  const hpPct = hud ? Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100)) : 100;
  const manaPct = hud ? Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100)) : 100;
  const xpPct = hud ? Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100)) : 0;
  const padTop = Math.max(12, safeTop);
  const padBot = Math.max(14, safeBottom);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#061b18',
        fontFamily: 'Georgia, "Times New Roman", serif',
        color: '#f5ead6',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        overscrollBehavior: 'none',
      }}
    >
      {/* Full-screen 3D Three.js WebGL2 Viewport */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />

      {/* Interactive Touch Surface (Floating Joystick / 3D Hero Spin) */}
      <div
        onPointerDown={handleArenaPointerDown}
        onPointerMove={handleArenaPointerMove}
        onPointerUp={handleArenaPointerUp}
        onPointerCancel={handleArenaPointerUp}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 4,
          touchAction: 'none',
          pointerEvents: hud?.mode === 'playing' || hud?.mode === 'inventory' ? 'auto' : 'none',
        }}
      />

      {/* Floating Runic Joystick Indicator */}
      {joyVisual.active && hud?.mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            left: joyVisual.originX - 54,
            top: joyVisual.originY - 54,
            width: 108,
            height: 108,
            borderRadius: '50%',
            border: '2px solid rgba(56, 225, 255, 0.55)',
            background: 'radial-gradient(circle, rgba(14, 165, 233, 0.16) 0%, rgba(6, 15, 26, 0.45) 100%)',
            boxShadow: '0 0 20px rgba(56, 225, 255, 0.25)',
            pointerEvents: 'none',
            zIndex: 8,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 54 - 22 + joyVisual.knobX,
              top: 54 - 22 + joyVisual.knobY,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #a5f3fc, #0284c7)',
              border: '2px solid #e0f2fe',
              boxShadow: '0 0 16px rgba(56, 246, 255, 0.75)',
            }}
          />
        </div>
      )}

      {/* Projected 3D Floating Damage Numbers & Popups */}
      {hud?.mode === 'playing' && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 9, overflow: 'hidden' }}>
          {hud.popups.map((p) => {
            const alpha = Math.max(0, 1 - Math.pow(p.age / p.duration, 1.8));
            const isCrit = p.kind === 'crit';
            const isLvl = p.kind === 'levelup';
            const isHeal = p.kind === 'heal';
            const isHit = p.kind === 'playerHit';
            const isLoot = p.kind === 'loot';
            const color = isLvl
              ? '#fde047'
              : isCrit
                ? '#ff3b30'
                : isHeal
                  ? '#4ade80'
                  : isHit
                    ? '#f87171'
                    : isLoot
                      ? '#38f6ff'
                      : '#f8fafc';
            return (
              <div
                key={p.id}
                style={{
                  position: 'absolute',
                  left: `${p.x * 100}%`,
                  top: `${p.y * 100}%`,
                  transform: `translate(-50%, -50%) scale(${isCrit ? 1.25 : isLvl ? 1.3 : 1})`,
                  opacity: alpha,
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontWeight: 900,
                  fontSize: isLvl ? 18 : isCrit ? 22 : isLoot ? 13 : 16,
                  color,
                  letterSpacing: isLvl ? 1.5 : 0.3,
                  textShadow:
                    '0 2px 4px rgba(0,0,0,0.95), 0 0 10px rgba(0,0,0,0.9), -1px -1px 0 #000, 1px 1px 0 #000',
                  whiteSpace: 'nowrap',
                }}
              >
                {p.text}
              </div>
            );
          })}
        </div>
      )}

      {/* TOP HUD (Playing) */}
      {hud && hud.mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: padTop,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            pointerEvents: 'none',
            zIndex: 12,
          }}
        >
          {/* Left: Hero Portrait Medallion + Bag Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto' }}>
            <button
              onClick={() => engineRef.current?.setMode('inventory')}
              style={{
                position: 'relative',
                width: 52,
                height: 52,
                borderRadius: '50%',
                border: '2.5px solid #c59648',
                background: 'radial-gradient(circle at 40% 30%, #1e3a5f, #090d16)',
                boxShadow: '0 4px 14px rgba(0,0,0,0.75), inset 0 0 12px rgba(56,225,255,0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <svg viewBox="0 0 36 36" width="34" height="34">
                <path d="M8 29 C9 20 13 17 18 17 C23 17 27 20 28 29" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                <polygon points="10,14 13,6 16,12 18,4 20,12 23,6 26,14" fill="#94a3b8" stroke="#38f6ff" strokeWidth="1" />
                <circle cx="15" cy="17" r="1.8" fill="#38f6ff" />
                <circle cx="21" cy="17" r="1.8" fill="#38f6ff" />
              </svg>
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  background: '#1c1917',
                  border: '1.5px solid #eab308',
                  borderRadius: 10,
                  padding: '1px 5px',
                  fontSize: 10,
                  fontWeight: 800,
                  fontFamily: 'system-ui, sans-serif',
                  color: '#fde047',
                }}
              >
                {hud.level}
              </span>
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div
                style={{
                  background: 'rgba(10, 10, 14, 0.78)',
                  border: '1px solid rgba(197, 150, 72, 0.45)',
                  borderRadius: 8,
                  padding: '4px 9px',
                  fontSize: 11,
                  fontFamily: 'system-ui, sans-serif',
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}>
                  <span style={{ color: '#fbbf24' }}>RIFT {hud.riftTier}</span>
                  <span style={{ color: '#fde68a' }}>✦ {hud.gold}</span>
                </div>
                <div
                  style={{
                    marginTop: 3,
                    height: 4,
                    width: 96,
                    background: 'rgba(255,255,255,0.12)',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${xpPct}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #38bdf8, #c084fc)',
                    }}
                  />
                </div>
              </div>

              <button
                onClick={() => engineRef.current?.setMode('inventory')}
                style={{
                  alignSelf: 'flex-start',
                  background: hud.hasNewLoot
                    ? 'linear-gradient(180deg, #b45309, #78350f)'
                    : 'rgba(18, 16, 22, 0.86)',
                  border: `1.5px solid ${hud.hasNewLoot ? '#fde047' : '#856536'}`,
                  borderRadius: 7,
                  padding: '4px 10px',
                  color: '#fef3c7',
                  fontSize: 11,
                  fontWeight: 800,
                  fontFamily: 'system-ui, sans-serif',
                  letterSpacing: 0.6,
                  cursor: 'pointer',
                  boxShadow: hud.hasNewLoot ? '0 0 14px rgba(251, 191, 36, 0.65)' : 'none',
                }}
              >
                {hud.hasNewLoot ? '✦ ARMORY (NEW!)' : 'ARMORY'}
              </button>
            </div>
          </div>

          {/* Right: Circular Minimap + Mute */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, pointerEvents: 'auto' }}>
            <div
              style={{
                position: 'relative',
                width: 68,
                height: 68,
                borderRadius: '50%',
                border: '2.5px solid #a17c42',
                background:
                  'radial-gradient(circle, rgba(34, 30, 26, 0.92) 0%, rgba(11, 24, 22, 0.96) 72%, rgba(127, 29, 29, 0.7) 100%)',
                boxShadow: '0 4px 14px rgba(0,0,0,0.8), inset 0 0 12px rgba(0,0,0,0.75)',
                overflow: 'hidden',
              }}
            >
              <svg viewBox="-1.15 -1.15 2.3 2.3" width="68" height="68">
                <circle cx="0" cy="0" r="0.98" fill="none" stroke="rgba(220,38,38,0.55)" strokeWidth="0.06" />
                {hud.minimap.map((ent, idx) => {
                  if (ent.kind === 'player') {
                    return <circle key={idx} cx={ent.x} cy={ent.z} r="0.12" fill="#38f6ff" stroke="#fff" strokeWidth="0.04" />;
                  }
                  if (ent.kind === 'boss') {
                    return <circle key={idx} cx={ent.x} cy={ent.z} r="0.19" fill="#ef4444" stroke="#fde047" strokeWidth="0.05" />;
                  }
                  if (ent.kind === 'chest') {
                    return <rect key={idx} x={ent.x - 0.11} y={ent.z - 0.11} width="0.22" height="0.22" fill="#fbbf24" />;
                  }
                  if (ent.kind === 'loot') {
                    return <circle key={idx} cx={ent.x} cy={ent.z} r="0.09" fill="#c084fc" />;
                  }
                  return (
                    <circle
                      key={idx}
                      cx={ent.x}
                      cy={ent.z}
                      r={ent.kind === 'elite' ? '0.11' : '0.07'}
                      fill={ent.kind === 'elite' ? '#f97316' : '#f87171'}
                    />
                  );
                })}
              </svg>
            </div>

            <button
              onClick={() => engineRef.current?.setMuted(!profile.muted)}
              style={{
                background: 'rgba(12, 12, 16, 0.8)',
                border: '1px solid rgba(197, 150, 72, 0.45)',
                borderRadius: 7,
                padding: '3px 8px',
                color: '#e5d4b3',
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'system-ui, sans-serif',
                cursor: 'pointer',
              }}
            >
              {profile.muted ? 'SFX OFF' : 'SFX ON'}
            </button>
          </div>
        </div>
      )}

      {/* TOP-CENTER BOSS BAR OR STAGE OBJECTIVE */}
      {hud && hud.mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: padTop + (hud.boss ? 58 : 60),
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(88vw, 350px)',
            pointerEvents: 'none',
            zIndex: 11,
            textAlign: 'center',
          }}
        >
          {hud.boss ? (
            <div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#fef2f2',
                  textShadow: '0 2px 8px #000, 0 0 12px rgba(239,68,68,0.65)',
                  letterSpacing: 0.6,
                }}
              >
                {hud.boss.name}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: '#fca5a5',
                  fontFamily: 'system-ui, sans-serif',
                  marginBottom: 4,
                  textShadow: '0 1px 4px #000',
                }}
              >
                Lvl {hud.boss.level} · {hud.boss.subtitle} {hud.boss.phase === 2 ? '· ENRAGED' : ''}
              </div>
              <div
                style={{
                  position: 'relative',
                  height: 15,
                  borderRadius: 8,
                  background: 'rgba(15, 6, 8, 0.88)',
                  border: '1.5px solid #b91c1c',
                  overflow: 'hidden',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.75)',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #991b1b, #ef4444, #f97316)',
                    transition: 'width 0.12s ease-out',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                    fontFamily: 'system-ui, sans-serif',
                    color: '#fff',
                    textShadow: '0 1px 3px #000',
                  }}
                >
                  {hud.boss.hp.toLocaleString()} / {hud.boss.maxHp.toLocaleString()}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'inline-block',
                background: 'rgba(10, 10, 14, 0.72)',
                border: '1px solid rgba(197, 150, 72, 0.35)',
                borderRadius: 999,
                padding: '4px 14px',
                fontSize: 11,
                fontFamily: 'system-ui, sans-serif',
                fontWeight: 700,
                color: '#f3e3c2',
                letterSpacing: 0.4,
              }}
            >
              {hud.stageObjective}
            </div>
          )}
        </div>
      )}

      {/* CINEMATIC STAGE / LEVEL / VICTORY / DEFEAT BANNER */}
      {hud?.banner && hud.mode !== 'title' && hud.mode !== 'inventory' && (
        <div
          style={{
            position: 'absolute',
            top: hud.mode === 'playing' ? '34%' : '32%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '92%',
            maxWidth: 420,
            textAlign: 'center',
            pointerEvents: hud.mode === 'playing' ? 'none' : 'auto',
            zIndex: 18,
            padding: '18px 20px',
            background:
              hud.banner.tone === 'victory'
                ? 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(16,12,8,0.92) 18%, rgba(16,12,8,0.92) 82%, rgba(0,0,0,0) 100%)'
                : 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(12,10,14,0.86) 20%, rgba(12,10,14,0.86) 80%, rgba(0,0,0,0) 100%)',
            borderTop: `1px solid ${hud.banner.tone === 'defeat' ? 'rgba(239,68,68,0.6)' : 'rgba(217,172,96,0.65)'}`,
            borderBottom: `1px solid ${hud.banner.tone === 'defeat' ? 'rgba(239,68,68,0.6)' : 'rgba(217,172,96,0.65)'}`,
          }}
        >
          <div
            style={{
              fontSize: hud.banner.tone === 'victory' ? 25 : 22,
              fontWeight: 900,
              letterSpacing: 2.5,
              color: hud.banner.tone === 'defeat' ? '#fca5a5' : '#fef3c7',
              textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 18px rgba(245,158,11,0.45)',
            }}
          >
            {hud.banner.title}
          </div>
          <div
            style={{
              marginTop: 5,
              fontSize: 12,
              fontFamily: 'system-ui, sans-serif',
              color: '#d6c4a5',
              letterSpacing: 0.6,
            }}
          >
            {hud.banner.subtitle}
          </div>

          {(hud.mode === 'victory' || hud.mode === 'defeat') && (
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                onClick={() => engineRef.current?.setMode('inventory')}
                style={{
                  padding: '10px 16px',
                  borderRadius: 8,
                  border: '1.5px solid #c59648',
                  background: 'rgba(28, 22, 18, 0.92)',
                  color: '#fde68a',
                  fontWeight: 800,
                  fontSize: 13,
                  fontFamily: 'system-ui, sans-serif',
                  cursor: 'pointer',
                }}
              >
                ARMORY
              </button>
              <button
                onClick={() =>
                  engineRef.current?.startRun(hud.mode === 'victory' ? hud.riftTier + 1 : hud.riftTier)
                }
                style={{
                  padding: '10px 20px',
                  borderRadius: 8,
                  border: '1.5px solid #fbbf24',
                  background: 'linear-gradient(180deg, #b91c1c, #7f1d1d)',
                  color: '#fffbeb',
                  fontWeight: 900,
                  fontSize: 13,
                  fontFamily: 'system-ui, sans-serif',
                  letterSpacing: 0.8,
                  cursor: 'pointer',
                  boxShadow: '0 0 18px rgba(220,38,38,0.55)',
                }}
              >
                {hud.mode === 'victory' ? `ENTER RIFT ${hud.riftTier + 1}` : 'RISE AGAIN'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* RECENT LOOT TOAST */}
      {hud?.recentLoot && hud.mode === 'playing' && (
        <div
          onClick={() => engineRef.current?.setMode('inventory')}
          style={{
            position: 'absolute',
            bottom: padBot + 102,
            left: '50%',
            transform: 'translateX(-50%)',
            background: RARITY_COLORS[hud.recentLoot.rarity].bg,
            border: `1.5px solid ${RARITY_COLORS[hud.recentLoot.rarity].border}`,
            borderRadius: 10,
            padding: '6px 14px',
            boxShadow: `0 0 18px ${RARITY_COLORS[hud.recentLoot.rarity].glow}55`,
            fontFamily: 'system-ui, sans-serif',
            fontSize: 12,
            fontWeight: 800,
            color: '#fff',
            zIndex: 14,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          ✦ Looted: <span style={{ color: RARITY_COLORS[hud.recentLoot.rarity].glow }}>{hud.recentLoot.name}</span> · Tap to Equip
        </div>
      )}

      {/* BOTTOM DIABLO-STYLE ORNATE ACTION BAR (HP GLOBE · 5 SKILLS · MANA GLOBE) */}
      {hud && hud.mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            bottom: padBot,
            left: 8,
            right: 8,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 6,
            zIndex: 15,
            pointerEvents: 'none',
          }}
        >
          {/* Crimson Health Globe */}
          <div
            style={{
              position: 'relative',
              width: 64,
              height: 64,
              borderRadius: '50%',
              border: '3px solid #6b5332',
              background: '#190608',
              boxShadow: '0 4px 16px rgba(0,0,0,0.9), inset 0 0 14px rgba(0,0,0,0.9)',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: `${hpPct}%`,
                background: 'linear-gradient(180deg, #ef4444 0%, #b91c1c 55%, #7f1d1d 100%)',
                boxShadow: '0 -4px 12px rgba(248, 113, 113, 0.7)',
                transition: 'height 0.14s ease-out',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 6,
                left: 10,
                width: 18,
                height: 11,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.28)',
                transform: 'rotate(-24deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'system-ui, sans-serif',
                fontWeight: 900,
                fontSize: 12,
                color: '#fff',
                textShadow: '0 1px 4px #000',
              }}
            >
              <span>{hud.hp}</span>
              <span style={{ fontSize: 8, opacity: 0.78 }}>HP</span>
            </div>
          </div>

          {/* Center Ornate 5-Skill Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 7px',
              borderRadius: 12,
              background: 'linear-gradient(180deg, rgba(31, 26, 24, 0.96), rgba(13, 11, 14, 0.98))',
              border: '2px solid #785b35',
              boxShadow: '0 6px 22px rgba(0,0,0,0.85), inset 0 1px 0 rgba(251, 191, 36, 0.28)',
              pointerEvents: 'auto',
            }}
          >
            {hud.skills.map((sk) => {
              const onCd = sk.cooldown > 0.05;
              const noMana = hud.mana < sk.manaCost;
              const disabled = onCd || noMana;
              const cdPct = onCd ? (sk.cooldown / sk.maxCooldown) * 100 : 0;
              return (
                <button
                  key={sk.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.triggerSkill(sk.id);
                  }}
                  style={{
                    position: 'relative',
                    width: 46,
                    height: 46,
                    borderRadius: 8,
                    border: `2px solid ${disabled ? '#3f3f46' : sk.accent}`,
                    background: disabled
                      ? 'linear-gradient(180deg, #18181b, #09090b)'
                      : 'radial-gradient(circle at 50% 35%, #1e293b, #090d16)',
                    boxShadow: disabled ? 'none' : `0 0 12px ${sk.accent}55`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    overflow: 'hidden',
                    cursor: disabled ? 'default' : 'pointer',
                    opacity: noMana && !onCd ? 0.55 : 1,
                  }}
                >
                  <SkillIcon id={sk.id} />
                  {onCd && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: `${cdPct}%`,
                        background: 'rgba(0, 0, 0, 0.72)',
                      }}
                    />
                  )}
                  {onCd && (
                    <span
                      style={{
                        position: 'absolute',
                        fontFamily: 'system-ui, sans-serif',
                        fontWeight: 900,
                        fontSize: 13,
                        color: '#f8fafc',
                        textShadow: '0 1px 3px #000',
                      }}
                    >
                      {sk.cooldown.toFixed(1)}
                    </span>
                  )}
                  {sk.manaCost > 0 && !onCd && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 1,
                        right: 3,
                        fontFamily: 'system-ui, sans-serif',
                        fontSize: 8,
                        fontWeight: 800,
                        color: '#7dd3fc',
                        textShadow: '0 1px 2px #000',
                      }}
                    >
                      {sk.manaCost}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Cobalt Mana / Aether Globe */}
          <div
            style={{
              position: 'relative',
              width: 64,
              height: 64,
              borderRadius: '50%',
              border: '3px solid #6b5332',
              background: '#060c1d',
              boxShadow: '0 4px 16px rgba(0,0,0,0.9), inset 0 0 14px rgba(0,0,0,0.9)',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: `${manaPct}%`,
                background: 'linear-gradient(180deg, #38bdf8 0%, #2563eb 55%, #1e3a8a 100%)',
                boxShadow: '0 -4px 12px rgba(56, 189, 248, 0.7)',
                transition: 'height 0.14s ease-out',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 6,
                left: 10,
                width: 18,
                height: 11,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.28)',
                transform: 'rotate(-24deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'system-ui, sans-serif',
                fontWeight: 900,
                fontSize: 12,
                color: '#fff',
                textShadow: '0 1px 4px #000',
              }}
            >
              <span>{hud.mana}</span>
              <span style={{ fontSize: 8, opacity: 0.78 }}>MP</span>
            </div>
          </div>
        </div>
      )}

      {/* TITLE OVERLAY (Floats over live animated torchlit 3D dungeon) */}
      {(!hud || hud.mode === 'title') && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: padTop + 42,
            paddingBottom: padBot + 42,
            paddingLeft: 24,
            paddingRight: 24,
            background:
              'linear-gradient(180deg, rgba(4,10,12,0.72) 0%, rgba(4,10,12,0.12) 45%, rgba(6,8,12,0.86) 100%)',
            zIndex: 20,
            pointerEvents: 'auto',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                fontSize: 11,
                fontFamily: 'system-ui, sans-serif',
                fontWeight: 800,
                letterSpacing: 3.5,
                color: '#38e1ff',
                textShadow: '0 0 12px rgba(56, 225, 255, 0.75)',
              }}
            >
              SHATTERED OBSIDIAN SANCTUM
            </div>
            <h1
              style={{
                margin: '8px 0 4px',
                fontSize: 40,
                fontWeight: 900,
                letterSpacing: 3,
                background: 'linear-gradient(180deg, #fff7ed 0%, #f59e0b 65%, #92400e 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.95))',
              }}
            >
              VOID WARDEN
            </h1>
            <div
              style={{
                fontSize: 13,
                color: '#d6c4a5',
                letterSpacing: 1.2,
                textShadow: '0 2px 6px #000',
              }}
            >
              3D Dark-Fantasy Action RPG · Rift Tier {profile.highestRift}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              width: '100%',
              maxWidth: 320,
              pointerEvents: 'auto',
            }}
          >
            <button
              type="button"
              onClick={() => engineRef.current?.startRun(profile.highestRift)}
              style={{
                width: '100%',
                padding: '15px 24px',
                borderRadius: 12,
                border: '2px solid #fbbf24',
                background: 'linear-gradient(180deg, #b91c1c 0%, #7f1d1d 100%)',
                color: '#fffbeb',
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: 2.2,
                cursor: 'pointer',
                touchAction: 'manipulation',
                boxShadow: '0 0 28px rgba(220, 38, 38, 0.65), inset 0 1px 0 rgba(255,255,255,0.28)',
              }}
            >
              ENTER THE RIFT
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.setMode('inventory')}
              style={{
                width: '100%',
                padding: '11px 20px',
                borderRadius: 10,
                border: '1.5px solid #9a743b',
                background: 'rgba(18, 16, 20, 0.88)',
                color: '#f3d9a4',
                fontSize: 13,
                fontWeight: 800,
                fontFamily: 'system-ui, sans-serif',
                letterSpacing: 1.4,
                cursor: 'pointer',
                touchAction: 'manipulation',
              }}
            >
              ARMORY & 3D HERO (LV.{profile.level})
            </button>

            <div
              style={{
                fontSize: 11,
                fontFamily: 'system-ui, sans-serif',
                color: '#9ca3af',
                textAlign: 'center',
                lineHeight: 1.45,
              }}
            >
              Drag anywhere to move · Auto-fires frost bolts · Tap skills to cast
            </div>
          </div>
        </div>
      )}

      {/* LIVE 3D INVENTORY / ARMORY SHOWCASE OVERLAY (Hero visible on left, ornate dark-iron grid on right!) */}
      {hud?.mode === 'inventory' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 22,
          }}
        >
          {/* Top Back Bar */}
          <div
            style={{
              position: 'absolute',
              top: padTop,
              left: 12,
              right: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              pointerEvents: 'auto',
            }}
          >
            <button
              onClick={() => engineRef.current?.setMode(hud.kills > 0 || hud.boss ? 'playing' : 'title')}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1.5px solid #b08846',
                background: 'rgba(15, 14, 18, 0.88)',
                color: '#fef3c7',
                fontWeight: 800,
                fontSize: 12,
                fontFamily: 'system-ui, sans-serif',
                letterSpacing: 1,
                cursor: 'pointer',
              }}
            >
              ← BACK
            </button>

            <div
              style={{
                background: 'rgba(12, 14, 18, 0.85)',
                border: '1px solid rgba(197, 150, 72, 0.5)',
                borderRadius: 8,
                padding: '6px 12px',
                fontFamily: 'system-ui, sans-serif',
                fontSize: 11,
                fontWeight: 800,
                color: '#fde68a',
              }}
            >
              LV.{profile.level} · ATK {stats.atk} · HP {stats.maxHp} · CRIT {stats.critChance}%
            </div>
          </div>

          {/* Left hint to rotate 3D hero */}
          <div
            style={{
              position: 'absolute',
              bottom: padBot + 16,
              left: 16,
              fontSize: 10,
              fontFamily: 'system-ui, sans-serif',
              color: 'rgba(209, 250, 229, 0.82)',
              textShadow: '0 1px 4px #000',
            }}
          >
            ⟲ Drag hero to rotate
          </div>

          {/* Ornate Right-Side Diablo Inventory Window */}
          <div
            style={{
              position: 'absolute',
              top: padTop + 56,
              right: 10,
              bottom: padBot + 14,
              width: 'min(58vw, 278px)',
              background: 'linear-gradient(180deg, rgba(22, 19, 22, 0.95) 0%, rgba(12, 10, 14, 0.97) 100%)',
              border: '2px solid #8c6936',
              borderRadius: 10,
              boxShadow: '0 12px 34px rgba(0,0,0,0.88), inset 0 0 18px rgba(0,0,0,0.75)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              pointerEvents: 'auto',
            }}
          >
            <div
              style={{
                padding: '10px 12px 8px',
                textAlign: 'center',
                borderBottom: '1px solid rgba(197, 150, 72, 0.35)',
                background: 'linear-gradient(180deg, rgba(66, 44, 22, 0.65), rgba(22, 18, 20, 0.2))',
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 900, color: '#fbbf24', letterSpacing: 1.5 }}>
                INVENTORY
              </div>
            </div>

            {/* Category Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 3,
                padding: '6px 6px 4px',
              }}
            >
              {SLOT_TABS.map((t) => {
                const active = invTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setInvTab(t.id);
                      const first = ITEMS.find((i) => i.slot === t.id);
                      if (first) setSelectedItemId(first.id);
                    }}
                    style={{
                      padding: '5px 2px',
                      borderRadius: 5,
                      border: `1px solid ${active ? '#f59e0b' : '#3f362c'}`,
                      background: active
                        ? 'linear-gradient(180deg, #991b1b, #5c1010)'
                        : 'rgba(26, 24, 28, 0.9)',
                      color: active ? '#fffbeb' : '#a8a29e',
                      fontSize: 10,
                      fontWeight: 800,
                      fontFamily: 'system-ui, sans-serif',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Item Slot Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gridAutoRows: 'minmax(92px, auto)',
                alignContent: 'start',
                gap: 7,
                padding: 8,
                overflowY: 'auto',
                flex: 1,
              }}
            >
              {tabItems.map((item) => {
                const owned = profile.ownedItems.includes(item.id);
                const equipped = profile.equipped[item.slot] === item.id;
                const selected = selectedItem?.id === item.id;
                const rar = RARITY_COLORS[item.rarity];
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItemId(item.id)}
                    style={{
                      position: 'relative',
                      padding: '10px 6px 8px',
                      borderRadius: 8,
                      border: `2px solid ${selected ? '#fff' : owned ? rar.border : '#27272a'}`,
                      background: owned ? rar.bg : 'rgba(15, 15, 18, 0.72)',
                      boxShadow: equipped ? `0 0 14px ${rar.glow}66` : 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                      opacity: owned ? 1 : 0.45,
                    }}
                  >
                    <ItemGlyph item={item} />
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        fontFamily: 'system-ui, sans-serif',
                        color: owned ? '#f8fafc' : '#71717a',
                        textAlign: 'center',
                        lineHeight: 1.2,
                      }}
                    >
                      {item.name}
                    </div>
                    {equipped && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 3,
                          right: 4,
                          fontSize: 8,
                          fontWeight: 900,
                          fontFamily: 'system-ui, sans-serif',
                          color: '#fde047',
                        }}
                      >
                        EQ
                      </span>
                    )}
                    {!owned && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 3,
                          left: 4,
                          fontSize: 8,
                          fontFamily: 'system-ui, sans-serif',
                          color: '#a1a1aa',
                        }}
                      >
                        DROP
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Item Inspector & Equip Action */}
            {selectedItem && (
              <div
                style={{
                  borderTop: '1px solid rgba(197, 150, 72, 0.35)',
                  padding: '9px 10px 10px',
                  background: 'rgba(10, 9, 12, 0.94)',
                  fontFamily: 'system-ui, sans-serif',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 900,
                      color: RARITY_COLORS[selectedItem.rarity].glow,
                    }}
                  >
                    {selectedItem.name}
                  </span>
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: RARITY_COLORS[selectedItem.rarity].border,
                    }}
                  >
                    {RARITY_COLORS[selectedItem.rarity].label}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 3, lineHeight: 1.35 }}>
                  {selectedItem.description}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginTop: 6,
                    fontSize: 10,
                    fontWeight: 800,
                    color: '#fde68a',
                  }}
                >
                  {selectedItem.atkBonus > 0 && <span>+{selectedItem.atkBonus} ATK</span>}
                  {selectedItem.hpBonus > 0 && <span>+{selectedItem.hpBonus} HP</span>}
                  {selectedItem.critBonus > 0 && <span>+{selectedItem.critBonus}% CRIT</span>}
                  {selectedItem.cdrBonus > 0 && <span>+{selectedItem.cdrBonus}% CDR</span>}
                </div>

                <button
                  disabled={
                    !profile.ownedItems.includes(selectedItem.id) ||
                    profile.equipped[selectedItem.slot] === selectedItem.id
                  }
                  onClick={() => engineRef.current?.equipItem(selectedItem.id)}
                  style={{
                    marginTop: 8,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 7,
                    border: '1.5px solid #d97706',
                    background: !profile.ownedItems.includes(selectedItem.id)
                      ? '#27272a'
                      : profile.equipped[selectedItem.slot] === selectedItem.id
                        ? '#14532d'
                        : 'linear-gradient(180deg, #b45309, #78350f)',
                    color: '#fffbeb',
                    fontSize: 11,
                    fontWeight: 900,
                    letterSpacing: 1,
                    cursor: profile.ownedItems.includes(selectedItem.id) ? 'pointer' : 'default',
                  }}
                >
                  {!profile.ownedItems.includes(selectedItem.id)
                    ? 'DEFEAT BOSSES TO UNLOCK'
                    : profile.equipped[selectedItem.slot] === selectedItem.id
                      ? 'EQUIPPED'
                      : 'EQUIP GEAR'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
