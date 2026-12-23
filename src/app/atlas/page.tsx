"use client";

import { TouchSetting, onControlTouch } from "@/components/TouchFeedback";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import dynamic from "next/dynamic";
import { StateMap, zoneColours } from "./StateMap";
import regions from "@/data/state-regions.json";
import { capitalFor, NIGERIA_STATES, type NigeriaStateProfile } from "@/data/nigeria-states";
import { getPlacesForState } from "@/data/nigeria-places";
import { ArrowRight, Box, Plane, Zap, Wifi, Search, Bus, GraduationCap } from "lucide-react";

const NigeriaGlobe = dynamic(() => import("@/components/home/NigeriaGlobe").then(mod => mod.NigeriaGlobe), {
  ssr: false, loading: () => <p role="status">Loading globe…</p>,
});
const profiles = regions.map(r => NIGERIA_STATES.find(s => s.slug === r.slug)!);
const zones = Array.from(new Set(profiles.map(s => s.zone))).sort();

export default function AtlasPage() {
  const [selectedState, setSelectedState] = useState<NigeriaStateProfile>(
    () => NIGERIA_STATES.find((s) => s.slug === "abuja") || NIGERIA_STATES[0]
  );
  const [zoneFilter, setZoneFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const [globe, setGlobe] = useState(false);

  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("state");
    const state = profiles.find(s => s.slug === slug);
    if (state) setSelectedState(state);
  }, []);

  const visibleStates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((s) => {
      const matchZone = zoneFilter === "ALL" || s.zone === zoneFilter;
      const matchQ =
        !q ||
        s.state.toLowerCase().includes(q) ||
        (s.slug === "abuja" && "fct".includes(q)) ||
        s.slug.includes(q) ||
        s.capital.toLowerCase().includes(q) ||
        regions.some(r => r.slug === s.slug && r.code.toLowerCase() === q);
      return matchZone && matchQ;
    });
  }, [zoneFilter, search]);

  const active = visibleStates.includes(selectedState) ? selectedState : visibleStates[0] ?? selectedState;
  // Keep the address shareable even when a search or zone chooses a
  // different profile. Preserve a state deep link during hydration.
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    if (!ready || !visibleStates.length) return;
    const url = new URL(location.href);
    if (!url.searchParams.has("state") && active.slug === "abuja") return;
    if (url.searchParams.get("state") === active.slug) return;
    url.searchParams.set("state", active.slug);
    history.replaceState(null, "", url);
  }, [ready, active.slug, visibleStates.length]);

  function clearFilters() {
    setZoneFilter("ALL");
    setSearch("");
  }
  function select(profile: NigeriaStateProfile) {
    if (!visibleStates.includes(profile)) clearFilters();
    setSelectedState(profile);
  }

  const selectedHref =
    active.slug === "lagos" ? "/lagos" : `/explore/${active.slug}`;
  const statePlaces = useMemo(
    () => getPlacesForState(active.slug),
    [active.slug]
  );

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navbar />
      <main data-atlas-view onPointerDownCapture={onControlTouch} className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#53dba9]">Nigeria · 36 states + FCT</p>
            <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Explore the <span className="local-accent">states</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <TouchSetting />
            <Link href="/feedback" className="hidden text-xs sm:block text-[#b5c8c8] underline underline-offset-4">Report a correction</Link>
          </div>
        </div>

        <div id="state-map" className="atlas-focus scroll-mt-24 rounded-2xl border border-white/10">
          <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:flex-wrap">
            <label className="col-span-2 flex min-w-0 flex-auto items-center rounded-xl border border-white/20 bg-[#09171c] px-3 focus-within:border-[#97f7d1]">
              <Search className="mr-2 h-4 w-4 shrink-0 text-[#b5c8c8]" />
              <input type="search" aria-label="Find a state or capital" value={search}
                onChange={e => setSearch(e.target.value)} placeholder="Find a state or capital"
                className="h-11 w-full min-w-0 bg-transparent text-base text-white placeholder:text-[#b5c8c8] focus:outline-none" />
            </label>
            <select aria-label="Select state" value={visibleStates.length ? active.slug : ""}
              onChange={e => select(profiles.find(s => s.slug === e.target.value)!)}
              className="h-11 min-w-0 flex-auto rounded-xl border border-white/20 bg-[#09171c] px-3 text-white">
              {!visibleStates.length && <option value="" disabled>No matches</option>}
              {profiles.map(s => <option key={s.slug} value={s.slug}>
                {s.slug === "abuja" ? "FCT" : s.state.replace(/ State$/, "")}
              </option>)}
            </select>
            <div className="flex grow rounded-xl border border-white/20 bg-[#09171c] p-0.5 sm:grow-0">
              {["States", "Globe"].map((item, index) => (
                <button key={item} type="button" aria-pressed={globe === !!index} onClick={() => setGlobe(!!index)}
                  className="flex-1 rounded-[10px] px-2 text-sm sm:px-3 font-semibold text-[#b5c8c8] aria-pressed:bg-[#97f7d1] aria-pressed:text-[#08231d]">{item}</button>
              ))}
            </div>
          </div>
          <div className="mb-3 flex items-center justify-between gap-2 sm:hidden">
            <select className="h-11 min-w-0 flex-1 rounded-xl border border-white/20 bg-[#09171c] px-3 text-white"
              aria-label="Filter by zone" value={zoneFilter} onChange={event => setZoneFilter(event.target.value)}>
              <option value="ALL">All zones</option>
              {zones.map(z => <option value={z} key={z}>{z}</option>)}
            </select>
            <button type="button" className="px-2 text-sm text-[#97f7d1]" onClick={clearFilters}>Reset</button>
          </div>
          <div className="mb-3 hidden flex-wrap gap-1 sm:flex">
            <button type="button" aria-pressed={zoneFilter === "ALL" && !search} onClick={clearFilters}
              className="rounded-lg border border-transparent px-2 text-xs text-white aria-pressed:border-white/40">All {profiles.length}</button>
            {zones.map(z => (
              <button type="button" key={z} aria-pressed={zoneFilter === z} onClick={() => setZoneFilter(z === zoneFilter ? "ALL" : z)}
                className="flex items-center gap-1.5 rounded-lg border border-transparent px-2 text-xs text-white hover:bg-white/10 aria-pressed:border-white/70">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: zoneColours[z] }} />{z}
              </button>
            ))}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-9">
            <div className="min-w-0 lg:col-span-7">
              {globe ? <>
                <NigeriaGlobe layer="states" matches={visibleStates} selectedState={active} onSelectState={select} />
                <p className="mt-2 text-center text-xs text-[#b5c8c8]">Drag to explore or tap a capital.</p>
              </> : <StateMap zone={zoneFilter} selected={active} matches={visibleStates} onSelect={select} />}
            </div>
            {visibleStates.length === 0 ? (
              <div role="status" className="py-4 text-white lg:col-span-5">
                <p>No states match these filters.</p>
                <button className="text-[#97f7d1] underline" onClick={clearFilters}>Clear filters</button>
              </div>
            ) : <div className="min-w-0 lg:col-span-5">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#53dba9]">
              {active.zone} · {active.slug === "abuja" ? "Seat" : "Capital"} · {capitalFor(active).name}
              </span>
              <h2 className="font-display mt-1 text-3xl font-bold text-white">
              {active.state}
              </h2>
              <p className="mt-2 text-sm text-[#b6b4ad]">{active.tagline}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/map?state=${active.slug}`} prefetch={false}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#97f7d1] px-4 text-sm font-bold text-[#08231d] hover:bg-[#bdffe7]">
                View {active.slug === "abuja" ? "FCT" : active.state} in 3D <ArrowRight size={16} />
                </Link>
                <Link href={selectedHref} prefetch={false}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-3 text-sm text-white hover:bg-white/10">
                  <Box size={16} /> Explore {active.slug === "lagos" ? "Lagos" : active.capital}
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 font-mono-tech text-xs">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#a5b4bc]">
                    <Plane className="h-3.5 w-3.5 text-[#00a862]" />
                  AIRPORT / POP
                  </div>
                  <div className="mt-1 text-white">
                  {active.airportCode} · {active.populationLabel}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#a5b4bc]">
                    <Zap className="h-3.5 w-3.5 text-[#f59e0b]" />
                  POWER GRID
                  </div>
                  <div className="mt-1 text-white">{active.powerScore}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#a5b4bc]">
                    <Wifi className="h-3.5 w-3.5 text-[#10b981]" />
                  INTERNET / FIBER
                  </div>
                  <div className="mt-1 text-white">{active.fiberStatus}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#a5b4bc]">
                    <Bus className="h-3.5 w-3.5 text-[#38bdf8]" />
                  LOCAL TRANSIT
                  </div>
                  <div className="mt-1 text-white">{active.transitLabel}</div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3 font-mono-tech text-xs">
                <span className="text-[#a5b4bc]">Rent Benchmark: </span>
                <span className="text-[#f59e0b]">{active.rentMonthlyRange}</span>
              </div>

            {statePlaces.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-[#a855f7]">
                    <GraduationCap className="h-3.5 w-3.5" />
                  Universities &amp; Key Landmarks in {active.state}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                  {statePlaces.map((pl) => (
                      <Link
                      key={pl.id}
                      href={
                        pl.has3DCampus && pl.campusSlug
                          ? `/explore/${pl.campusSlug}`
                          : "/places"
                      }
                      className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#e4e4e7] hover:border-[#a855f7] hover:text-white"
                    >
                      {pl.shortName}
                      {pl.has3DCampus ? " · 3D" : ""}
                      </Link>
                  ))}
                  </div>
                </div>
            )}

              <Link href="/guides" className="mt-4 inline-block text-sm text-[#97f7d1] underline underline-offset-4">Survival guides</Link>
            </div>}
          </div>
        </div>

        <h2 className="font-display mt-8 text-2xl font-semibold text-white" aria-live="polite">
          {visibleStates.length === profiles.length ? "All states and the FCT" : `${visibleStates.length} matching ${visibleStates.length === 1 ? "region" : "regions"}`}
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleStates.map((st) => {
            const href = st.slug === "lagos" ? "/lagos" : `/explore/${st.slug}`;
            return (
              <div
                key={st.slug}
                onClick={() => { select(st); document.getElementById("state-map")?.scrollIntoView(); }}
                className={`cursor-pointer rounded-xl border p-5 transition ${
                  st.slug === active.slug
                    ? "border-[#00a862] bg-[#171412]"
                    : "border-white/10 bg-[#121215] hover:border-white/25"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="font-mono-tech text-[10px] uppercase tracking-wider"
                      style={{ color: st.accentColor }}
                    >
                      {st.zone}
                    </span>
                    <h3 className="font-display mt-0.5 text-lg font-semibold text-white">
                      <button type="button" className="text-left hover:underline">{capitalFor(st).name}</button>
                    </h3>
                    <div className="text-xs text-[#9a9891]">{st.state}</div>
                  </div>
                  <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono-tech text-[10px] text-[#9a9891]">
                    {st.airportCode}
                  </span>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#b6b4ad]">
                  {st.tagline}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono-tech text-[10px] text-[#10b981]">
                    {st.rentMonthlyRange}
                  </span>
                  <Link
                    prefetch={false} href={href}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-white transition hover:bg-[#00a862] hover:text-[#0b1620]"
                  >
                    <Box className="h-3 w-3" />
                    3D Voxels →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
