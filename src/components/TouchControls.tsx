import { useRef, useState } from 'react';
import { ArrowUp, Footprints, Heart, MessageSquare, Shield, Sparkles, Sword } from 'lucide-react';
import type { InputManager } from '../game/inputManager';
import type { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  input: InputManager;
  nearbyInteract: HudSnapshot['nearbyInteract'];
  onInteract: () => void;
  onAttack: () => void;
  onDodge: () => void;
}

export function TouchControls({
  input,
  nearbyInteract,
  onInteract,
  onAttack,
  onDodge,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    input.setJoystick(dx / maxR, -dy / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    input.setJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-7 sm:pb-6">
      {/* Virtual Joystick (Left) */}
      <div
        ref={baseRef}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#FFD36B]/55 bg-[#172A45]/58 shadow-lg"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        aria-label="Harakat joystigi"
      >
        <div className="h-14 w-14 rounded-full border border-[#CBD7E5]/25 bg-[#294B70]/45" />
        <div
          className="absolute h-11 w-11 rounded-full border-2 border-[#FFD36B] bg-[#294B70] shadow-md"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Combat & Movement Buttons (Right) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        {/* Top Row: Interact + Dodge + Sprint */}
        <div className="flex items-center gap-2.5">
          {nearbyInteract && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 bg-[#172A45]/88 shadow-lg active:scale-95 ${
                nearbyInteract.kind === 'npc'
                  ? 'border-[#FFD36B] text-[#FFD36B]'
                  : nearbyInteract.kind === 'pet'
                    ? 'border-[#E98BD9] text-[#E98BD9]'
                    : 'border-[#65CFFF] text-[#65CFFF]'
              }`}
              aria-label={nearbyInteract.label}
            >
              {nearbyInteract.kind === 'npc' && <MessageSquare className="h-4 w-4" />}
              {nearbyInteract.kind === 'pet' && <Heart className="h-4 w-4 fill-[#E98BD9]" />}
              {nearbyInteract.kind === 'crystal' && <Sparkles className="h-4 w-4" />}
              <span className="text-[8px] font-extrabold uppercase text-white">F</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              onDodge();
            }}
            className="flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-[#65CFFF]/80 bg-[#172A45]/85 text-[#65CFFF] shadow-lg active:scale-95"
            aria-label="Dodge"
          >
            <Shield className="h-4 w-4" />
            <span className="text-[8px] font-extrabold uppercase text-white">Qoch</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSprintActive(true);
              input.setTouchSprint(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setSprintActive(false);
              input.setTouchSprint(false);
            }}
            onPointerCancel={() => {
              setSprintActive(false);
              input.setTouchSprint(false);
            }}
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-95 ${
              sprintActive
                ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                : 'border-[#FFD36B]/70 bg-[#172A45]/82 text-[#FFD36B]'
            }`}
            aria-label="Yugurish"
          >
            <Footprints className="h-4 w-4" />
            <span className="text-[8px] font-extrabold uppercase">Yugur</span>
          </button>
        </div>

        {/* Bottom Primary Action Row: Attack + Jump */}
        <div className="flex items-end gap-2.5">
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              onAttack();
            }}
            className="flex h-15 w-15 flex-col items-center justify-center rounded-full border-2 border-[#FF8D6B] bg-[#B83F52]/92 text-white shadow-xl transition-transform active:scale-95"
            aria-label="Hujum"
          >
            <Sword className="h-6 w-6 text-[#FFD36B]" />
            <span className="text-[9px] font-extrabold uppercase tracking-wider">Hujum</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              input.triggerTouchJump(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              input.triggerTouchJump(false);
            }}
            onPointerCancel={() => {
              input.triggerTouchJump(false);
            }}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#FFD36B] bg-[#294B70]/92 text-white shadow-xl transition-transform active:scale-95"
            aria-label="Sakrash"
          >
            <ArrowUp className="h-6 w-6 text-[#FFD36B]" />
            <span className="text-[9px] font-extrabold uppercase tracking-wider">Sakra</span>
          </button>
        </div>
      </div>
    </div>
  );
}
