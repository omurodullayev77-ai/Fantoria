import { Compass, Navigation, X } from 'lucide-react';
import type { BiomeId, HudSnapshot } from '../game/types';
import {
  BIOME_INFOS,
  CRYSTAL_BEACONS,
  FROZEN_POND_CENTER,
  FROZEN_POND_RADIUS,
  SKY_BRIDGE_END,
  SKY_BRIDGE_START,
  SKY_ISLAND_CENTER,
  SKY_ISLAND_RADIUS,
  WORLD_PLAY_RADIUS,
} from '../game/worldMath';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onFastTravel: (x: number, z: number, biome: BiomeId, label: string, yaw?: number) => void;
  onClose: () => void;
}

export function WorldMapModal({ hud, onFastTravel, onClose }: WorldMapModalProps) {
  const size = 320;
  const half = size / 2;
  const scale = (half - 20) / WORLD_PLAY_RADIUS;

  const toX = (wx: number) => half + wx * scale;
  const toY = (wz: number) => half + wz * scale;

  const arrowDeg = ((-hud.yaw * 180) / Math.PI) + 180;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/72 p-3 sm:p-5">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-3xl p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Fantoria Ochiq Dunyo xaritasi"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#FFD36B]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#FFD36B] sm:text-xl">
                Fantoria Xaritasi
              </h2>
              <p className="text-[11px] font-bold text-[#CBD7E5]">
                5 ta hudud · {hud.discoveredCount}/{hud.totalCrystals} Kristall topildi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Xaritani yopish"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#294B70] text-white hover:bg-[#355f8d]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.15fr_0.85fr]">
          {/* Interactive Stylized SVG Open World Map */}
          <div className="flex items-center justify-center rounded-2xl border border-[#FFD36B]/25 bg-[#101B3C] p-3">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="h-auto w-full max-w-[330px]"
              aria-label="Ochiq dunyo hududlari xaritasi"
            >
              {/* Valley outer ring */}
              <circle cx={half} cy={half} r={half - 10} fill="#1E4D36" stroke="#6F7E91" strokeWidth="6" />

              {/* Biome painted zones */}
              <circle cx={toX(-54)} cy={toY(-44)} r={42 * scale} fill="#A8DAF2" fillOpacity="0.65" />
              <circle cx={toX(60)} cy={toY(14)} r={45 * scale} fill="#E3BC76" fillOpacity="0.72" />
              <circle cx={toX(-48)} cy={toY(50)} r={42 * scale} fill="#494284" fillOpacity="0.72" />
              <circle cx={toX(0)} cy={toY(0)} r={34 * scale} fill="#53B646" fillOpacity="0.78" />

              {/* Frozen lake */}
              <circle
                cx={toX(FROZEN_POND_CENTER.x)}
                cy={toY(FROZEN_POND_CENTER.z)}
                r={FROZEN_POND_RADIUS * scale}
                fill="#7CE4FF"
                stroke="#E9F4FA"
                strokeWidth="1.5"
              />

              {/* Greenhaven River */}
              <path
                d={`M ${toX(-38)} ${toY(-4.5)} Q ${toX(-12)} ${toY(-11)} ${toX(0)} ${toY(-4.5)} T ${toX(36)} ${toY(-4.5)}`}
                fill="none"
                stroke="#28C9C1"
                strokeWidth="8"
                strokeLinecap="round"
              />

              {/* Connecting Trails */}
              <line x1={toX(0)} y1={toY(10)} x2={toX(0)} y2={toY(-22)} stroke="#D6A96E" strokeWidth="3" strokeDasharray="3 3" />
              <line x1={toX(0)} y1={toY(-22)} x2={toX(-54)} y2={toY(-44)} stroke="#CBD7E5" strokeWidth="2.5" strokeDasharray="3 3" />
              <line x1={toX(0)} y1={toY(10)} x2={toX(60)} y2={toY(14)} stroke="#FFD36B" strokeWidth="2.5" strokeDasharray="3 3" />
              <line x1={toX(0)} y1={toY(10)} x2={toX(-48)} y2={toY(50)} stroke="#E98BD9" strokeWidth="2.5" strokeDasharray="3 3" />

              {/* Magic Sky Bridge & Floating Sky Island */}
              <line
                x1={toX(SKY_BRIDGE_START.x)}
                y1={toY(SKY_BRIDGE_START.z)}
                x2={toX(SKY_BRIDGE_END.x)}
                y2={toY(SKY_BRIDGE_END.z)}
                stroke="#65CFFF"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle
                cx={toX(SKY_ISLAND_CENTER.x)}
                cy={toY(SKY_ISLAND_CENTER.z)}
                r={SKY_ISLAND_RADIUS * scale}
                fill="#53BC4A"
                stroke="#985CEB"
                strokeWidth="2.8"
              />

              {/* Discoverable Crystal Beacons */}
              {CRYSTAL_BEACONS.map((b) => {
                const found = hud.discoveredCrystalIds.includes(b.id);
                return (
                  <g key={b.id}>
                    <circle
                      cx={toX(b.x)}
                      cy={toY(b.z)}
                      r={found ? 4.5 : 4}
                      fill={found ? '#FFD36B' : b.color}
                      stroke="#172A45"
                      strokeWidth="1.4"
                    />
                  </g>
                );
              })}

              {/* Compact biome labels */}
              <text x={toX(0)} y={toY(28)} textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">
                Greenhaven
              </text>
              <text x={toX(-56)} y={toY(-66)} textAnchor="middle" fill="#E9F4FA" fontSize="9" fontWeight="800">
                Kristall Tog‘lari
              </text>
              <text x={toX(60)} y={toY(38)} textAnchor="middle" fill="#FFF2B2" fontSize="9" fontWeight="800">
                Sunset Cho‘li
              </text>
              <text x={toX(-48)} y={toY(75)} textAnchor="middle" fill="#F4C7F0" fontSize="9" fontWeight="800">
                Sehrli O‘rmon
              </text>
              <text x={toX(SKY_ISLAND_CENTER.x)} y={toY(SKY_ISLAND_CENTER.z - 22)} textAnchor="middle" fill="#D5B8FF" fontSize="9" fontWeight="800">
                Osmon Oroli
              </text>

              {/* Player directional marker */}
              <g transform={`translate(${toX(hud.x)}, ${toY(hud.z)}) rotate(${arrowDeg})`}>
                <polygon
                  points="0,-8 6,6 0,2.5 -6,6"
                  fill="#FFD36B"
                  stroke="#172A45"
                  strokeWidth="1.8"
                />
              </g>
            </svg>
          </div>

          {/* Region Cards with Quick Travel */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD36B]">
              Hududlar va Tez Sayohat
            </span>
            {BIOME_INFOS.map((b) => {
              const isHere = hud.biomeId === b.id;
              const travelTarget =
                b.id === 'greenhaven'
                  ? { x: 0, z: 10.5, yaw: Math.PI }
                  : b.id === 'mountains'
                    ? { x: -42, z: -32, yaw: -Math.PI * 0.72 }
                    : b.id === 'desert'
                      ? { x: 48, z: 12, yaw: Math.PI * 0.5 }
                      : b.id === 'forest'
                        ? { x: -38, z: 42, yaw: -Math.PI * 0.25 }
                        : { x: SKY_ISLAND_CENTER.x - 4, z: SKY_ISLAND_CENTER.z + 6, yaw: Math.PI * 0.85 };
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onFastTravel(travelTarget.x, travelTarget.z, b.id, b.name, travelTarget.yaw)}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.99] ${
                    isHere
                      ? 'border-[#FFD36B] bg-[#294B70]'
                      : 'border-white/12 bg-[#101B3C]/70 hover:bg-[#294B70]/75'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                      style={{ backgroundColor: b.color }}
                    />
                    <div>
                      <div className="text-xs font-extrabold text-white">{b.name}</div>
                      <div className="text-[10px] font-semibold text-[#CBD7E5]">{b.subtitle}</div>
                    </div>
                  </div>
                  <Navigation className={`h-4 w-4 shrink-0 ${isHere ? 'text-[#FFD36B]' : 'text-[#65CFFF]'}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
