import { useState } from "react";
import regions from "@/data/state-regions.json";
import paths from "@/data/state-paths.json";
import { capitalFor, NIGERIA_STATES, type NigeriaStateProfile, type GeoZone } from "@/data/nigeria-states";

export const zoneColours: Record<GeoZone, string> = {
  "North-West": "#487baf", "North-East": "#3e948e", "North-Central": "#7273b0",
  "South-West": "#bf8247", "South-East": "#b16983", "South-South": "#318769", FCT: "#9d9655",
};

const states = regions.map(region => ({
  ...region,
  profile: NIGERIA_STATES.find(state => state.slug === region.slug)!,
  path: paths[region.slug as keyof typeof paths],
}));

const smallStates = new Set(["AN","AK","BY","CR","EB","EK","EN","GO","IM","KT","LA","ON","OS","RI","AB"]);

// Zoom into the chosen zone so the smallest states stay easy to tap.
// The grid uses two scene kilometres per SVG unit.
function zoneView(zone: string) {
  const members = states.filter(s => s.profile.zone === zone);
  if (!members.length) return "22 24 686 565";
  const west = Math.min(...members.map(r => r.west));
  const north = Math.min(...members.map(r => r.north));
  const east = Math.max(...members.map(r => r.east));
  const south = Math.max(...members.map(r => r.south));
  return [(west + 734) / 2 - 12, (north + 608) / 2 - 12,
    (east - west) / 2 + 24, (south - north) / 2 + 24].join(" ");
}

type Props = {
  zone: string;
  selected: NigeriaStateProfile;
  matches: NigeriaStateProfile[];
  onSelect: (profile: NigeriaStateProfile) => void;
};

export function StateMap({ zone, selected, matches, onSelect }: Props) {
  const [hover, setHover] = useState<NigeriaStateProfile | null>(null);
  const target = hover && matches.includes(hover) ? hover : selected;
  return (
    <div className="-mx-3 sm:mx-0">
      <svg viewBox={zoneView(zone)} role="group" aria-label="Nigeria’s states and Federal Capital Territory"
        className="mx-auto block aspect-[686/565] w-full max-w-[640px] overflow-hidden" onPointerLeave={() => setHover(null)}>
        {states.map(({ profile, path }) => (
          <path key={profile.slug} d={path} fillRule="evenodd" stroke="#0e2630" strokeWidth="1.6"
            strokeLinejoin="round" fill={profile === selected && matches.length ? "#97f7d1" : zoneColours[profile.zone]}
            opacity={matches.includes(profile) ? 1 : .26}
            role="button" aria-label={profile.state} aria-pressed={profile === selected}
            tabIndex={zone === "ALL" || zone === profile.zone ? 0 : -1} className="cursor-pointer outline-none hover:brightness-125 focus-visible:brightness-125"
            onPointerEnter={e => { if (e.pointerType === "mouse") setHover(profile); }}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(profile)} onBlur={() => setHover(null)}
            onClick={() => { setHover(null); onSelect(profile); }}
            onKeyDown={e => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(profile); }
            }}
          />
        ))}
        <g pointerEvents="none" aria-hidden="true">
          {matches.length > 0 && <path d={paths[target.slug as keyof typeof paths]} fill="none" stroke="#fff9cf" strokeWidth="2.6" />}
          {states.map(({ profile, code, label, x, y }) => {
            const active = selected === profile;
            const small = smallStates.has(code);
            const detail = zone !== "ALL";
            if (detail && zone !== profile.zone) return null;
            return (
              <text key={code} x={x} y={y} textAnchor="middle" dominantBaseline="central"
                fontSize={detail ? Math.min(12, 49 / (label.length * .59)) : small ? 17 : 18} fontWeight="700"
                fill={active ? "#05271d" : "#fff"} stroke={active ? "#97f7d1" : "#122733"}
                strokeWidth="3" paintOrder="stroke" opacity={matches.includes(profile) ? 1 : .48}>
                {!detail && small ? code : label}
              </text>
            );
          })}
        </g>
      </svg>
      <p className="text-center text-sm font-semibold text-[#97f7d1]" aria-live="polite">
        {matches.length ? target.state + " · " + capitalFor(target).name : "Try another state or zone"}
      </p>
      <p className="mt-1 text-center text-[11px] text-[#b5c8c8]">
        Approximate boundaries · 2 km grid · <a className="underline" href="https://www.geoboundaries.org/">GRID3 via geoBoundaries</a>
        <span className="block">Choose a zone to zoom in · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></span>
      </p>
    </div>
  );
}
