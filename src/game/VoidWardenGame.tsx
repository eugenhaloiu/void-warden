'use dom';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeHeroStats, DEFAULT_PROFILE, getItemById, ITEMS, RARITY_COLORS } from '../data/items';
import type {
  GearItem,
  HapticKind,
  HudSnapshot,
  ItemSlot,
  PlayerProfile,
  SkillId,
} from '../types/game';
import { ART_ASSETS } from './artAssets';
import { VoidWardenEngine } from './engine';

interface VoidWardenGameProps {
  dom?: import('expo/dom').DOMProps;
  initialProfile: PlayerProfile;
  safeTop: number;
  safeBottom: number;
  onHaptic: (kind: HapticKind) => Promise<void>;
  onSaveProfile: (profile: PlayerProfile) => Promise<void>;
}

/**
 * Rich multi-layered painted-look dark-fantasy RPG ability icons
 */
function SkillIcon({ id }: { id: SkillId }) {
  if (id === 'volley') {
    return (
      <svg viewBox="0 0 44 44" width="38" height="38">
        <defs>
          <radialGradient id="sv_bg" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#061224" stopOpacity="1" />
          </radialGradient>
          <linearGradient id="sv_beam" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
            <stop offset="60%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" fill="url(#sv_bg)" />
        <path d="M5 35 L33 9" stroke="url(#sv_beam)" strokeWidth="4" strokeLinecap="round" />
        <path d="M4 23 L25 6" stroke="url(#sv_beam)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M16 39 L37 18" stroke="url(#sv_beam)" strokeWidth="2.6" strokeLinecap="round" />
        <polygon points="36,6 27,10 32,15" fill="#e0f2fe" />
        <polygon points="28,4 20,7 24,11" fill="#bae6fd" />
        <polygon points="40,15 32,18 36,22" fill="#bae6fd" />
      </svg>
    );
  }
  if (id === 'frost') {
    return (
      <svg viewBox="0 0 44 44" width="38" height="38">
        <defs>
          <radialGradient id="fr_bg" cx="50%" cy="65%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#071326" />
          </radialGradient>
          <linearGradient id="fr_ice" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" fill="url(#fr_bg)" />
        <polygon points="22,4 29,24 22,39 15,24" fill="url(#fr_ice)" stroke="#e0f2fe" strokeWidth="1.2" />
        <polygon points="11,14 17,28 10,38 6,25" fill="url(#fr_ice)" stroke="#bae6fd" strokeWidth="1" />
        <polygon points="33,14 38,25 34,38 27,28" fill="url(#fr_ice)" stroke="#bae6fd" strokeWidth="1" />
        <circle cx="22" cy="18" r="2.2" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'nova') {
    return (
      <svg viewBox="0 0 44 44" width="38" height="38">
        <defs>
          <radialGradient id="nv_bg" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#38f6ff" />
            <stop offset="58%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#0b061a" />
          </radialGradient>
        </defs>
        <rect width="44" height="44" fill="url(#nv_bg)" />
        <circle cx="22" cy="22" r="14" fill="none" stroke="#c084fc" strokeWidth="2.2" strokeDasharray="6 3" />
        <circle cx="22" cy="22" r="8.5" fill="none" stroke="#7dd3fc" strokeWidth="2" />
        <path d="M22 4 L24 16 L36 14 L26 22 L36 30 L24 28 L22 40 L20 28 L8 30 L18 22 L8 14 L20 16 Z" fill="#e0f2fe" opacity="0.82" />
      </svg>
    );
  }
  if (id === 'dash') {
    return (
      <svg viewBox="0 0 44 44" width="38" height="38">
        <defs>
          <linearGradient id="ds_bg" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#042f2e" />
            <stop offset="100%" stopColor="#0d9488" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" fill="url(#ds_bg)" />
        <path d="M6 31 C14 23 22 17 36 10 L28 22 L37 22 L16 37 L21 25 Z" fill="#5eead4" stroke="#f0fdfa" strokeWidth="1.4" />
        <path d="M5 20 L18 13" stroke="#99f6e4" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" width="38" height="38">
      <defs>
        <radialGradient id="pt_bg" cx="50%" cy="60%" r="60%">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#170608" />
        </radialGradient>
        <radialGradient id="pt_liq" cx="38%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="40%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>
      <rect width="44" height="44" fill="url(#pt_bg)" />
      <rect x="17" y="5" width="10" height="4" rx="1.5" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
      <path d="M18 9 H26 V15 L33 25 C34.5 31 29.5 37 22 37 C14.5 37 9.5 31 11 25 L18 15 Z" fill="url(#pt_liq)" stroke="#fecaca" strokeWidth="1.6" />
      <ellipse cx="18" cy="24" rx="3" ry="4.5" fill="#ffffff" opacity="0.38" transform="rotate(-18 18 24)" />
    </svg>
  );
}

/**
 * Rich shaded dark-fantasy RPG equipment icons for the Inventory grid
 */
function ItemGlyph({ item }: { item: GearItem }) {
  const accent = item.visual.glowColor;
  const base = item.visual.primaryColor;
  const uid = item.id;
  if (item.slot === 'weapon') {
    return (
      <svg viewBox="0 0 48 48" width="40" height="40">
        <defs>
          <radialGradient id={`g_${uid}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="22" fill={`url(#g_${uid})`} />
        <path d="M11 38 Q35 30 36 10" fill="none" stroke={base} strokeWidth="6" strokeLinecap="round" />
        <path d="M11 38 Q35 30 36 10" fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
        <line x1="11" y1="38" x2="36" y2="10" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.8" />
        <line x1="10" y1="12" x2="37" y2="36" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="41,40 30,36 36,29" fill={accent} />
      </svg>
    );
  }
  if (item.slot === 'armor') {
    return (
      <svg viewBox="0 0 48 48" width="40" height="40">
        <defs>
          <linearGradient id={`g_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="50%" stopColor={base} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <path d="M9 15 L17 9 L24 14 L31 9 L39 15 L35 38 L24 43 L13 38 Z" fill={`url(#g_${uid})`} stroke={accent} strokeWidth="2" />
        <path d="M16 20 H32 M17 26 H31 M19 32 H29" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <polygon points="24,16 28,23 24,30 20,23" fill={accent} />
      </svg>
    );
  }
  if (item.slot === 'relic') {
    return (
      <svg viewBox="0 0 48 48" width="40" height="40">
        <defs>
          <radialGradient id={`g_${uid}`} cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor={accent} />
            <stop offset="100%" stopColor={base} />
          </radialGradient>
        </defs>
        <polygon points="24,5 38,21 24,43 10,21" fill={`url(#g_${uid})`} stroke="#fef3c7" strokeWidth="1.6" />
        <polygon points="24,12 31,21 24,34 17,21" fill="#ffffff" opacity="0.32" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" width="40" height="40">
      <defs>
        <radialGradient id={`g_${uid}`} cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor={accent} />
          <stop offset="100%" stopColor={base} />
        </radialGradient>
      </defs>
      <path d="M5 20 Q12 8 18 20 M43 20 Q36 8 30 20" fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="24" r="12" fill={`url(#g_${uid})`} stroke="#f8fafc" strokeWidth="1.5" />
      <circle cx="20" cy="23" r="2.2" fill="#0f172a" />
      <circle cx="28" cy="23" r="2.2" fill="#0f172a" />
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
  const [showcaseTilt, setShowcaseTilt] = useState<number>(0);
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
      setShowcaseTilt((prev) => Math.max(-24, Math.min(24, prev + dx * 0.25)));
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

  const equippedWeapon = getItemById(profile.equipped.weapon);
  const equippedArmor = getItemById(profile.equipped.armor);
  const showcaseAuraColor = equippedWeapon?.visual.glowColor || '#38e1ff';
  const showcaseSecondaryGlow = equippedArmor?.visual.glowColor || '#38bdf8';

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
        background: '#06201b',
        fontFamily: 'Georgia, "Times New Roman", serif',
        color: '#f5ead6',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        overscrollBehavior: 'none',
      }}
    >
      {/* Full-screen 3D Three.js WebGL2 + UnrealBloomPass Viewport */}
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

      {/* Interactive Touch Surface (Floating Joystick / Hero Showcase Parallax) */}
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

      {/* Floating Runic Joystick */}
      {joyVisual.active && hud?.mode === 'playing' && (
        <div
          style={{
            position: 'absolute',
            left: joyVisual.originX - 54,
            top: joyVisual.originY - 54,
            width: 108,
            height: 108,
            borderRadius: '50%',
            border: '2px solid rgba(56, 225, 255, 0.58)',
            background: 'radial-gradient(circle, rgba(14, 165, 233, 0.16) 0%, rgba(6, 15, 26, 0.45) 100%)',
            boxShadow: '0 0 22px rgba(56, 225, 255, 0.28)',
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
              background: 'radial-gradient(circle at 35% 35%, #e0f2fe, #0284c7)',
              border: '2px solid #ffffff',
              boxShadow: '0 0 18px rgba(56, 246, 255, 0.85)',
            }}
          />
        </div>
      )}

      {/* Floating 3D Damage Numbers */}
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
                  transform: `translate(-50%, -50%) scale(${isCrit ? 1.28 : isLvl ? 1.32 : 1})`,
                  opacity: alpha,
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontWeight: 900,
                  fontSize: isLvl ? 18 : isCrit ? 22 : isLoot ? 13 : 16,
                  color,
                  letterSpacing: isLvl ? 1.5 : 0.3,
                  textShadow:
                    '0 2px 4px rgba(0,0,0,0.98), 0 0 10px rgba(0,0,0,0.95), -1px -1px 0 #000, 1px 1px 0 #000',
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
          {/* Left: High-Detail Painted Hero Portrait Medallion + Armory Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto' }}>
            <button
              type="button"
              onClick={() => engineRef.current?.setMode('inventory')}
              style={{
                position: 'relative',
                width: 54,
                height: 54,
                borderRadius: '50%',
                border: '2.5px solid #d4a353',
                background: '#090d16',
                boxShadow: '0 4px 16px rgba(0,0,0,0.85), 0 0 12px rgba(56,225,255,0.35)',
                padding: 0,
                cursor: 'pointer',
                overflow: 'visible',
                touchAction: 'manipulation',
              }}
            >
              <img
                src={ART_ASSETS.heroPortrait}
                alt="Void Warden"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  background: 'linear-gradient(180deg, #292524, #0c0a09)',
                  border: '1.5px solid #eab308',
                  borderRadius: 10,
                  padding: '1px 5px',
                  fontSize: 10,
                  fontWeight: 900,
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
                  background: 'rgba(12, 10, 14, 0.82)',
                  border: '1px solid rgba(212, 163, 83, 0.5)',
                  borderRadius: 8,
                  padding: '4px 9px',
                  fontSize: 11,
                  fontFamily: 'system-ui, sans-serif',
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800 }}>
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
                type="button"
                onClick={() => engineRef.current?.setMode('inventory')}
                style={{
                  alignSelf: 'flex-start',
                  background: hud.hasNewLoot
                    ? 'linear-gradient(180deg, #b45309, #78350f)'
                    : 'linear-gradient(180deg, rgba(32, 26, 22, 0.92), rgba(14, 12, 16, 0.95))',
                  border: `1.5px solid ${hud.hasNewLoot ? '#fde047' : '#a17c42'}`,
                  borderRadius: 7,
                  padding: '4px 10px',
                  color: '#fef3c7',
                  fontSize: 11,
                  fontWeight: 800,
                  fontFamily: 'system-ui, sans-serif',
                  letterSpacing: 0.6,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  boxShadow: hud.hasNewLoot ? '0 0 14px rgba(251, 191, 36, 0.7)' : '0 2px 8px rgba(0,0,0,0.6)',
                }}
              >
                {hud.hasNewLoot ? '✦ ARMORY (NEW!)' : 'ARMORY'}
              </button>
            </div>
          </div>

          {/* Right: Circular Dungeon Minimap + Mute */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, pointerEvents: 'auto' }}>
            <div
              style={{
                position: 'relative',
                width: 68,
                height: 68,
                borderRadius: '50%',
                border: '2.5px solid #b58d4b',
                background:
                  'radial-gradient(circle, rgba(38, 32, 26, 0.92) 0%, rgba(11, 24, 22, 0.96) 72%, rgba(127, 29, 29, 0.72) 100%)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.85), inset 0 0 12px rgba(0,0,0,0.8)',
                overflow: 'hidden',
              }}
            >
              <svg viewBox="-1.15 -1.15 2.3 2.3" width="68" height="68">
                <circle cx="0" cy="0" r="0.98" fill="none" stroke="rgba(239,68,68,0.6)" strokeWidth="0.06" />
                {hud.minimap.map((ent, idx) => {
                  if (ent.kind === 'player') {
                    return <circle key={idx} cx={ent.x} cy={ent.z} r="0.12" fill="#38f6ff" stroke="#fff" strokeWidth="0.04" />;
                  }
                  if (ent.kind === 'boss') {
                    return <circle key={idx} cx={ent.x} cy={ent.z} r="0.2" fill="#ef4444" stroke="#fde047" strokeWidth="0.05" />;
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
                      r={ent.kind === 'elite' ? '0.11' : '0.075'}
                      fill={ent.kind === 'elite' ? '#f97316' : '#f87171'}
                    />
                  );
                })}
              </svg>
            </div>

            <button
              type="button"
              onClick={() => engineRef.current?.setMuted(!profile.muted)}
              style={{
                background: 'rgba(12, 12, 16, 0.85)',
                border: '1px solid rgba(212, 163, 83, 0.5)',
                borderRadius: 7,
                padding: '3px 8px',
                color: '#e5d4b3',
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'system-ui, sans-serif',
                cursor: 'pointer',
                touchAction: 'manipulation',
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
            top: padTop + (hud.boss ? 84 : 78),
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(82vw, 316px)',
            pointerEvents: 'none',
            zIndex: 11,
            textAlign: 'center',
          }}
        >
          {hud.boss ? (
            <div>
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 900,
                  color: '#fef2f2',
                  textShadow: '0 2px 10px #000, 0 0 14px rgba(239,68,68,0.75)',
                  letterSpacing: 0.7,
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
                  height: 16,
                  borderRadius: 8,
                  background: 'rgba(15, 6, 8, 0.9)',
                  border: '1.5px solid #dc2626',
                  overflow: 'hidden',
                  boxShadow: '0 4px 18px rgba(0,0,0,0.85)',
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
                    fontWeight: 900,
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
                background: 'rgba(12, 10, 14, 0.78)',
                border: '1px solid rgba(212, 163, 83, 0.45)',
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

      {/* CINEMATIC STAGE / VICTORY / DEFEAT BANNER */}
      {hud?.banner && hud.mode !== 'title' && hud.mode !== 'inventory' && (
        <div
          style={{
            position: 'absolute',
            top: hud.mode === 'playing' ? '30%' : '34%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '92%',
            maxWidth: 420,
            textAlign: 'center',
            pointerEvents: hud.mode === 'playing' ? 'none' : 'auto',
            zIndex: 18,
            padding: '18px 20px',
            background:
              'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(12,9,12,0.92) 18%, rgba(12,9,12,0.92) 82%, rgba(0,0,0,0) 100%)',
            borderTop: `1.5px solid ${hud.banner.tone === 'defeat' ? 'rgba(239,68,68,0.65)' : 'rgba(217,172,96,0.72)'}`,
            borderBottom: `1.5px solid ${hud.banner.tone === 'defeat' ? 'rgba(239,68,68,0.65)' : 'rgba(217,172,96,0.72)'}`,
          }}
        >
          <div
            style={{
              fontSize: hud.banner.tone === 'victory' ? 25 : 21,
              fontWeight: 900,
              letterSpacing: 2.4,
              color: hud.banner.tone === 'defeat' ? '#fca5a5' : '#fef3c7',
              textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 18px rgba(245,158,11,0.5)',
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
                type="button"
                onClick={() => engineRef.current?.setMode('inventory')}
                style={{
                  padding: '10px 16px',
                  borderRadius: 8,
                  border: '1.5px solid #d4a353',
                  background: 'rgba(28, 22, 18, 0.94)',
                  color: '#fde68a',
                  fontWeight: 800,
                  fontSize: 13,
                  fontFamily: 'system-ui, sans-serif',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                ARMORY
              </button>
              <button
                type="button"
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
                  touchAction: 'manipulation',
                  boxShadow: '0 0 18px rgba(220,38,38,0.6)',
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
            bottom: padBot + 104,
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
          ✦ Looted:{' '}
          <span style={{ color: RARITY_COLORS[hud.recentLoot.rarity].glow }}>{hud.recentLoot.name}</span> · Tap to
          Equip
        </div>
      )}

      {/* BOTTOM DIABLO-STYLE ORNATE ACTION BAR */}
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
              width: 66,
              height: 66,
              borderRadius: '50%',
              border: '3px solid #8a6a3b',
              background: '#190608',
              boxShadow: '0 4px 18px rgba(0,0,0,0.95), inset 0 0 16px rgba(0,0,0,0.92), 0 0 10px rgba(220,38,38,0.35)',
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
                background: 'linear-gradient(180deg, #f87171 0%, #dc2626 42%, #7f1d1d 100%)',
                boxShadow: '0 -4px 14px rgba(248, 113, 113, 0.78)',
                transition: 'height 0.14s ease-out',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 6,
                left: 10,
                width: 19,
                height: 11,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.32)',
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
              <span style={{ fontSize: 8, opacity: 0.8 }}>HP</span>
            </div>
          </div>

          {/* Center Sculpted Iron 5-Skill Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 7px',
              borderRadius: 12,
              background: 'linear-gradient(180deg, rgba(38, 30, 24, 0.96), rgba(14, 11, 13, 0.98))',
              border: '2px solid #967240',
              boxShadow: '0 6px 24px rgba(0,0,0,0.9), inset 0 1px 0 rgba(251, 191, 36, 0.35)',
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
                  type="button"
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
                    border: `2px solid ${disabled ? '#3f3f46' : '#c79a4c'}`,
                    background: '#090b10',
                    boxShadow: disabled ? 'none' : `0 0 12px ${sk.accent}55, inset 0 0 6px ${sk.accent}44`,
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
                        background: 'rgba(0, 0, 0, 0.76)',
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
                        fontWeight: 900,
                        color: '#bae6fd',
                        textShadow: '0 1px 3px #000',
                      }}
                    >
                      {sk.manaCost}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Cobalt Mana Globe */}
          <div
            style={{
              position: 'relative',
              width: 66,
              height: 66,
              borderRadius: '50%',
              border: '3px solid #8a6a3b',
              background: '#060c1d',
              boxShadow: '0 4px 18px rgba(0,0,0,0.95), inset 0 0 16px rgba(0,0,0,0.92), 0 0 10px rgba(37,99,235,0.35)',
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
                background: 'linear-gradient(180deg, #60efff 0%, #2563eb 48%, #1e3a8a 100%)',
                boxShadow: '0 -4px 14px rgba(56, 189, 248, 0.78)',
                transition: 'height 0.14s ease-out',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 6,
                left: 10,
                width: 19,
                height: 11,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.32)',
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
              <span style={{ fontSize: 8, opacity: 0.8 }}>MP</span>
            </div>
          </div>
        </div>
      )}

      {/* TITLE OVERLAY */}
      {(!hud || hud.mode === 'title') && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: padTop + 34,
            paddingBottom: padBot + 34,
            paddingLeft: 24,
            paddingRight: 24,
            background:
              'linear-gradient(180deg, rgba(4,10,12,0.74) 0%, rgba(4,10,12,0.08) 44%, rgba(6,8,12,0.88) 100%)',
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
                textShadow: '0 0 12px rgba(56, 225, 255, 0.78)',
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
              HD Dark-Fantasy Action RPG · Rift Tier {profile.highestRift}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: '100%' }}>
              <button
                type="button"
                onClick={() => engineRef.current?.startBossRush(profile.highestRift)}
                style={{
                  padding: '11px 10px',
                  borderRadius: 10,
                  border: '1.5px solid #dc2626',
                  background: 'rgba(42, 12, 12, 0.9)',
                  color: '#fca5a5',
                  fontSize: 12,
                  fontWeight: 800,
                  fontFamily: 'system-ui, sans-serif',
                  letterSpacing: 0.9,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                DRAGON BOSS
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.setMode('inventory')}
                style={{
                  padding: '11px 10px',
                  borderRadius: 10,
                  border: '1.5px solid #a17c42',
                  background: 'rgba(18, 16, 20, 0.9)',
                  color: '#f3d9a4',
                  fontSize: 12,
                  fontWeight: 800,
                  fontFamily: 'system-ui, sans-serif',
                  letterSpacing: 0.9,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                ARMORY (LV.{profile.level})
              </button>
            </div>

            <div
              style={{
                fontSize: 11,
                fontFamily: 'system-ui, sans-serif',
                color: '#cbd5e1',
                textAlign: 'center',
                textShadow: '0 1px 4px #000',
              }}
            >
              Drag anywhere to move · Auto-fires frost bolts · Tap skills to cast
            </div>
          </div>
        </div>
      )}

      {/* HIGH-DETAIL ARMORY / INVENTORY SHOWCASE (Full Sculpted Hero on Left + Ornate Diablo Grid on Right) */}
      {hud?.mode === 'inventory' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 22,
            background:
              'radial-gradient(circle at 26% 52%, rgba(16, 185, 129, 0.22) 0%, rgba(5, 36, 28, 0.55) 55%, rgba(4, 14, 14, 0.85) 100%)',
          }}
        >
          {/* Left-side High-Detail Sculpted Full-Body Hero Showcase */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: padTop + 54,
              bottom: padBot + 24,
              width: '48vw',
              maxWidth: 230,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            {/* Luminous equipment aura behind hero */}
            <div
              style={{
                position: 'absolute',
                width: 190,
                height: 290,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${showcaseAuraColor}55 0%, ${showcaseSecondaryGlow}22 50%, transparent 75%)`,
                filter: 'blur(18px)',
              }}
            />
            <img
              src={ART_ASSETS.heroShowcase}
              alt="Void Warden Hero"
              style={{
                position: 'relative',
                width: '104%',
                maxHeight: '78vh',
                objectFit: 'contain',
                transform: `perspective(600px) rotateY(${showcaseTilt}deg)`,
                filter: `drop-shadow(0 14px 20px rgba(0,0,0,0.92)) drop-shadow(0 0 18px ${showcaseAuraColor}66)`,
                transition: 'transform 0.08s ease-out',
              }}
            />
          </div>

          {/* Top Bar */}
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
              type="button"
              onClick={() => engineRef.current?.setMode(hud.kills > 0 || hud.boss ? 'playing' : 'title')}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1.5px solid #c59648',
                background: 'rgba(15, 14, 18, 0.9)',
                color: '#fef3c7',
                fontWeight: 800,
                fontSize: 12,
                fontFamily: 'system-ui, sans-serif',
                letterSpacing: 1,
                cursor: 'pointer',
                touchAction: 'manipulation',
              }}
            >
              ← BACK
            </button>

            <div
              style={{
                background: 'rgba(12, 14, 18, 0.88)',
                border: '1px solid rgba(212, 163, 83, 0.55)',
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

          {/* Left parallax hint */}
          <div
            style={{
              position: 'absolute',
              bottom: padBot + 14,
              left: 16,
              fontSize: 10,
              fontFamily: 'system-ui, sans-serif',
              color: 'rgba(209, 250, 229, 0.85)',
              textShadow: '0 1px 4px #000',
            }}
          >
            ⟲ Drag hero to tilt
          </div>

          {/* Right-side Ornate Dark-Iron Inventory Window */}
          <div
            style={{
              position: 'absolute',
              top: padTop + 56,
              right: 10,
              bottom: padBot + 14,
              width: 'min(55vw, 268px)',
              background: 'linear-gradient(180deg, rgba(24, 20, 22, 0.95) 0%, rgba(12, 10, 14, 0.98) 100%)',
              border: '2px solid #967240',
              borderRadius: 10,
              boxShadow: '0 14px 36px rgba(0,0,0,0.92), inset 0 0 18px rgba(0,0,0,0.78)',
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
                borderBottom: '1px solid rgba(212, 163, 83, 0.4)',
                background: 'linear-gradient(180deg, rgba(72, 48, 22, 0.72), rgba(22, 18, 20, 0.2))',
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 900, color: '#fbbf24', letterSpacing: 1.6 }}>
                INVENTORY
              </div>
            </div>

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
                    type="button"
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
                        : 'rgba(26, 24, 28, 0.92)',
                      color: active ? '#fffbeb' : '#a8a29e',
                      fontSize: 10,
                      fontWeight: 800,
                      fontFamily: 'system-ui, sans-serif',
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gridAutoRows: 'minmax(94px, auto)',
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
                    type="button"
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
                      justifyContent: 'center',
                      gap: 4,
                      cursor: 'pointer',
                      touchAction: 'manipulation',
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

            {selectedItem && (
              <div
                style={{
                  borderTop: '1px solid rgba(212, 163, 83, 0.4)',
                  padding: '9px 10px 10px',
                  background: 'rgba(10, 9, 12, 0.96)',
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
                  type="button"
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
                    touchAction: 'manipulation',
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
