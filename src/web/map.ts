import type { ContentPack, EmpireView, FleetId, SystemId } from "../core";
import { ART_BOX, artMarkup, artWidth, hullSprite, shipArt, spriteMarkup, spriteSize } from "./sprites";

const SVG_NS = "http://www.w3.org/2000/svg";
/** Screen pixels within which a tap hits a star or fleet. Keeps touch targets ~44pt. */
const TAP_RADIUS_PX = 26;
/** Movement before a press counts as a drag rather than a tap. */
const TAP_SLOP_PX = 10;
const LONG_PRESS_MS = 500;

interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoutePreview {
  fleetId: FleetId;
  /** Systems the fleet will pass through, ending at the destination. */
  route: SystemId[];
  turns: number;
}

export interface MapScene {
  view: EmpireView;
  selectedSystem: SystemId | null;
  selectedFleet: FleetId | null;
  preview: RoutePreview | null;
  /** Draw the player's supply network. */
  showSupply: boolean;
  /** Extra text under some systems' names (the colonization planner's planet values). */
  annotations?: Map<SystemId, { text: string; color: string }>;
  /** Systems the selected fleet can't be sent to right now (drawn dimmed). */
  blocked?: Set<SystemId>;
  /** Systems where a naval command could be based (highlighted while choosing one). */
  commandSites?: Set<SystemId>;
}

export type MapTarget = { kind: "system"; id: SystemId } | { kind: "fleet"; id: FleetId };

export interface MapHandlers {
  onTap(target: MapTarget | null): void;
  onLongPress(target: MapTarget, clientX: number, clientY: number): void;
  /** Dragging from one of the player's fleets; `final` on release. */
  onDragOrder(fleetId: FleetId, systemId: SystemId | null, final: boolean): void;
}

interface FleetMarker {
  id: FleetId;
  x: number;
  y: number;
  own: boolean;
}

type Gesture = {
  startX: number;
  startY: number;
  moved: boolean;
  pinchDist: number;
  /** Set when the press began on one of the player's fleets. */
  dragFleet: FleetId | null;
  longPressTimer: number;
  longPressed: boolean;
};

/**
 * The galaxy map: an SVG with touch pan, pinch zoom, wheel zoom, tap and
 * long-press, and drag-to-order from a fleet. It renders an EmpireView only,
 * so it can never show what the player isn't allowed to know.
 */
export class GalaxyMap {
  readonly svg: SVGSVGElement;
  private view: View = { x: 0, y: 0, w: 1000, h: 1000 };
  private bounds = { minX: 0, minY: 0, maxX: 1000, maxY: 1000 };
  private scene: MapScene | null = null;
  private galaxyKey = "";
  private markers: FleetMarker[] = [];
  private pointers = new Map<number, { x: number; y: number }>();
  private gesture: Gesture | null = null;
  private frame = 0;
  /** Set when a new galaxy arrives; the fit waits until the element has a real size. */
  private needsFit = false;
  /** A centerOn() request that arrived before the first fit. */
  private pendingCenter: { x: number; y: number } | null = null;

  constructor(
    parent: HTMLElement,
    private readonly pack: ContentPack,
    private readonly handlers: MapHandlers,
  ) {
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.classList.add("map");
    parent.appendChild(this.svg);
    this.bindInput();
    new ResizeObserver(() => this.fitAspect()).observe(this.svg);
  }

  setScene(scene: MapScene): void {
    const key = scene.view.systems.map((s) => `${s.x},${s.y}`).join(";");
    if (key !== this.galaxyKey) {
      this.galaxyKey = key;
      this.needsFit = true;
    }
    this.scene = scene;
    this.updateBounds();
    this.requestRender();
  }

  /** The charted part of the galaxy, padded; the view can't zoom out much beyond it. */
  private updateBounds(): void {
    if (!this.scene) return;
    const charted = this.scene.view.systems.filter((s) => s.charted);
    if (charted.length === 0) return;
    const xs = charted.map((s) => s.x);
    const ys = charted.map((s) => s.y);
    const pad = 80;
    this.bounds = { minX: Math.min(...xs) - pad, minY: Math.min(...ys) - pad, maxX: Math.max(...xs) + pad, maxY: Math.max(...ys) + pad };
  }

  /** Frame the whole galaxy in the space the HUD leaves free. */
  fitGalaxy(): void {
    if (!this.scene) return;
    this.updateBounds();
    const { width, height } = this.size();
    const bw = this.bounds.maxX - this.bounds.minX;
    const bh = this.bounds.maxY - this.bounds.minY;
    const landscape = width > height;
    const top = 110;
    const bottom = landscape ? 90 : Math.min(height * 0.3, 260);
    const right = landscape ? Math.min(width * 0.45, 440) : 0;
    const usableW = width - right;
    const usableH = Math.max(height - top - bottom, height * 0.35);
    const scale = Math.max(bw / usableW, bh / usableH);
    const cx = this.bounds.minX + bw / 2;
    const cy = this.bounds.minY + bh / 2;
    this.view = { x: cx - (usableW / 2) * scale, y: cy - (top + usableH / 2) * scale, w: width * scale, h: height * scale };
    this.requestRender();
  }

  /** Pan so a point sits in the visible middle, zooming in if very far out. */
  centerOn(x: number, y: number): void {
    if (this.needsFit) {
      this.pendingCenter = { x, y };
      return;
    }
    const { width } = this.size();
    const comfortable = width * 1.6;
    if (this.view.w > comfortable * 1.5) {
      this.view.h *= comfortable / this.view.w;
      this.view.w = comfortable;
    }
    this.view.x = x - this.view.w / 2;
    this.view.y = y - this.view.h * 0.35;
    this.requestRender();
  }

  private size() {
    const rect = this.svg.getBoundingClientRect();
    return { width: Math.max(rect.width, 1), height: Math.max(rect.height, 1) };
  }

  /** World units per screen pixel. */
  private scale(): number {
    return this.view.w / this.size().width;
  }

  /** Keep the view's aspect ratio equal to the element's so scaling stays uniform. */
  private fitAspect(): void {
    const { width, height } = this.size();
    const cx = this.view.x + this.view.w / 2;
    const cy = this.view.y + this.view.h / 2;
    this.view.h = (this.view.w * height) / width;
    this.view.x = cx - this.view.w / 2;
    this.view.y = cy - this.view.h / 2;
    this.requestRender();
  }

  private toWorld(clientX: number, clientY: number) {
    const rect = this.svg.getBoundingClientRect();
    const s = this.scale();
    return { x: this.view.x + (clientX - rect.left) * s, y: this.view.y + (clientY - rect.top) * s };
  }

  private zoomAt(clientX: number, clientY: number, factor: number): void {
    const bw = this.bounds.maxX - this.bounds.minX;
    const newW = Math.min(Math.max(this.view.w * factor, 250), Math.max(bw * 2.5, 1200));
    const actual = newW / this.view.w;
    const p = this.toWorld(clientX, clientY);
    this.view.x = p.x - (p.x - this.view.x) * actual;
    this.view.y = p.y - (p.y - this.view.y) * actual;
    this.view.w *= actual;
    this.view.h *= actual;
    this.requestRender();
  }

  // ---------- hit testing ----------

  private nearestSystem(clientX: number, clientY: number, radiusPx: number): SystemId | null {
    if (!this.scene) return null;
    const p = this.toWorld(clientX, clientY);
    let best: SystemId | null = null;
    let bestDist = Math.max(radiusPx * this.scale(), 20);
    for (const system of this.scene.view.systems) {
      if (!system.charted) continue;
      const d = Math.hypot(system.x - p.x, system.y - p.y);
      if (d <= bestDist) {
        bestDist = d;
        best = system.id;
      }
    }
    return best;
  }

  private nearestFleet(clientX: number, clientY: number, ownOnly: boolean): FleetMarker | null {
    const p = this.toWorld(clientX, clientY);
    let best: FleetMarker | null = null;
    let bestDist = TAP_RADIUS_PX * this.scale();
    for (const marker of this.markers) {
      if (ownOnly && !marker.own) continue;
      const d = Math.hypot(marker.x - p.x, marker.y - p.y);
      if (d <= bestDist) {
        bestDist = d;
        best = marker;
      }
    }
    return best;
  }

  /** Fleets win over stars when both are under the finger: their icons sit beside the star. */
  private targetAt(clientX: number, clientY: number): MapTarget | null {
    const fleet = this.nearestFleet(clientX, clientY, false);
    if (fleet) return { kind: "fleet", id: fleet.id };
    const system = this.nearestSystem(clientX, clientY, TAP_RADIUS_PX);
    return system === null ? null : { kind: "system", id: system };
  }

  // ---------- input ----------

  private bindInput(): void {
    const svg = this.svg;

    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        const own = this.nearestFleet(e.clientX, e.clientY, true);
        const gesture: Gesture = {
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          pinchDist: 0,
          dragFleet: own?.id ?? null,
          longPressTimer: 0,
          longPressed: false,
        };
        gesture.longPressTimer = window.setTimeout(() => {
          if (this.gesture !== gesture || gesture.moved) return;
          const target = this.targetAt(gesture.startX, gesture.startY);
          if (!target) return;
          gesture.longPressed = true;
          navigator.vibrate?.(10);
          this.handlers.onLongPress(target, gesture.startX, gesture.startY);
        }, LONG_PRESS_MS);
        this.gesture = gesture;
      } else if (this.pointers.size === 2 && this.gesture) {
        // A second finger always means pinch, even if the first was on a fleet.
        const [a, b] = [...this.pointers.values()];
        this.cancelDrag();
        this.gesture.pinchDist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        this.gesture.moved = true;
        this.gesture.dragFleet = null;
        clearTimeout(this.gesture.longPressTimer);
      }
    });

    svg.addEventListener("pointermove", (e) => {
      const prev = this.pointers.get(e.pointerId);
      const gesture = this.gesture;
      if (!prev || !gesture || gesture.longPressed) return;
      const next = { x: e.clientX, y: e.clientY };
      this.pointers.set(e.pointerId, next);

      if (this.pointers.size === 1) {
        if (!gesture.moved && Math.hypot(next.x - gesture.startX, next.y - gesture.startY) > TAP_SLOP_PX) {
          gesture.moved = true;
          clearTimeout(gesture.longPressTimer);
        }
        if (!gesture.moved) return;
        if (gesture.dragFleet !== null) {
          this.handlers.onDragOrder(gesture.dragFleet, this.nearestSystem(next.x, next.y, 44), false);
          return;
        }
        const s = this.scale();
        this.view.x -= (next.x - prev.x) * s;
        this.view.y -= (next.y - prev.y) * s;
        this.requestRender();
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (gesture.pinchDist > 0 && dist > 0) this.zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, gesture.pinchDist / dist);
        gesture.pinchDist = dist;
      }
    });

    const end = (e: PointerEvent) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      const gesture = this.gesture;
      if (this.pointers.size > 0 || !gesture) return;
      clearTimeout(gesture.longPressTimer);
      this.gesture = null;
      if (gesture.longPressed) return;
      if (gesture.moved && gesture.dragFleet !== null) {
        const target = e.type === "pointerup" ? this.nearestSystem(e.clientX, e.clientY, 44) : null;
        this.handlers.onDragOrder(gesture.dragFleet, target, true);
      } else if (!gesture.moved && e.type === "pointerup") {
        this.handlers.onTap(this.targetAt(e.clientX, e.clientY));
      }
    };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    svg.addEventListener("contextmenu", (e) => e.preventDefault());

    svg.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * 0.0015));
      },
      { passive: false },
    );
  }

  private cancelDrag(): void {
    if (this.gesture?.dragFleet != null && this.gesture.moved) this.handlers.onDragOrder(this.gesture.dragFleet, null, true);
  }

  // ---------- rendering ----------

  private requestRender(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.render();
    });
  }

  private render(): void {
    const scene = this.scene;
    if (this.needsFit && scene && this.svg.getBoundingClientRect().width > 1) {
      this.needsFit = false;
      this.fitGalaxy();
      if (this.pendingCenter) {
        this.centerOn(this.pendingCenter.x, this.pendingCenter.y);
        this.pendingCenter = null;
      }
    }
    this.svg.setAttribute("viewBox", `${this.view.x} ${this.view.y} ${this.view.w} ${this.view.h}`);
    if (!scene) return;

    const { view } = scene;
    const s = this.scale();
    const px = (n: number) => n * s;
    const systems = view.systems;
    const color = (empireId: number) => view.empires[empireId]!.color;
    const parts: string[] = [];

    const look = this.mapLook(view);
    parts.push(look.grid === "stars" ? this.starfield() : this.themeGrid(look, this.radarCenter(view)));

    // Star Trek: a soft wash of each empire's colour around its worlds (stellar cartography).
    if (look.territory) {
      parts.push(`<g class="territory">`);
      for (const system of systems) {
        const owner = system.colonies[0]?.empireId;
        if (system.charted && owner !== undefined) parts.push(`<circle cx="${system.x}" cy="${system.y}" r="${TERRITORY}" fill="${color(owner)}"/>`);
      }
      parts.push(`</g>`);
    }

    // Sensor coverage, drawn as one faint layer so overlaps don't stack up.
    parts.push(`<g class="sensors">`);
    for (const sensor of view.sensors) {
      if (sensor.range > 0) parts.push(`<circle cx="${sensor.x}" cy="${sensor.y}" r="${sensor.range}"/>`);
    }
    parts.push(`</g>`);

    // Own minefields: a dotted ring around the system.
    for (const field of view.minefields) {
      const sys = systems[field.systemId]!;
      parts.push(`<circle class="minefield" cx="${sys.x}" cy="${sys.y}" r="${px(30)}" stroke="${color(view.viewerId)}" stroke-width="${px(1.5)}" stroke-dasharray="${px(1)} ${px(5)}"/>`);
    }
    const supplied = new Set(scene.showSupply ? view.supplied : []);
    const myColor = color(view.viewerId);
    for (const lane of view.lanes) {
      const a = systems[lane.a]!;
      const b = systems[lane.b]!;
      const dots = look.laneDots ? ` stroke-dasharray="${px(1)} ${px(5)}"` : "";
      parts.push(`<line class="lane" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${px(look.grid === "stars" ? 1.5 : 1.2)}"${dots}/>`);
    }
    // Resupply points (colonies and depots): a soft halo where fleets refill and repair.
    for (const id of supplied) {
      const sys = systems[id]!;
      parts.push(`<circle class="supply-lane" cx="${sys.x}" cy="${sys.y}" r="${px(26)}" fill="${myColor}" stroke="none"/>`);
    }

    // Standing orders of the player's fleets.
    const fleetById = new Map(view.fleets.map((f) => [f.id, f]));
    for (const fleet of view.fleets) {
      if (!fleet.own || !fleet.route || fleet.route.length === 0 || fleet.id === scene.preview?.fleetId) continue;
      const points = [`${fleet.x},${fleet.y}`, ...fleet.route.map((id) => `${systems[id]!.x},${systems[id]!.y}`)];
      const width = fleet.id === scene.selectedFleet ? 2.5 : 1.5;
      parts.push(`<polyline class="route" points="${points.join(" ")}" stroke="${color(fleet.empireId)}" stroke-width="${px(width)}" stroke-dasharray="${px(6)} ${px(6)}"/>`);
    }

    // The order being set up right now.
    const preview = scene.preview;
    if (preview) {
      const fleet = fleetById.get(preview.fleetId);
      if (fleet) {
        const points = [`${fleet.x},${fleet.y}`, ...preview.route.map((id) => `${systems[id]!.x},${systems[id]!.y}`)];
        parts.push(`<polyline class="route preview" points="${points.join(" ")}" stroke-width="${px(3)}" stroke-dasharray="${px(8)} ${px(5)}"/>`);
        const dest = systems[preview.route[preview.route.length - 1] ?? fleet.position.systemId]!;
        parts.push(`<circle class="preview-dest" cx="${dest.x}" cy="${dest.y}" r="${px(18)}" stroke-width="${px(2.5)}"/>`);
        const label = preview.turns === 0 ? "here" : preview.turns === 1 ? "1 turn" : `${preview.turns} turns`;
        parts.push(`<text class="preview-label" x="${dest.x}" y="${dest.y - px(26)}" font-size="${px(14)}">${label}</text>`);
      }
    }

    const starRadius = Math.max(8, px(6));
    const survey = this.pack.presentation.surveyColors;
    for (const system of systems) {
      if (!system.charted) continue;
      const starType = this.pack.starTypes.find((t) => t.id === system.starType);
      // One ring per empire with colonies here; capitals get a second ring; old sightings are dashed.
      const owners = [...new Set(system.colonies.map((c) => c.empireId))];
      owners.forEach((empireId, i) => {
        const mine = system.colonies.filter((c) => c.empireId === empireId);
        const r = starRadius + px(5 + i * 5);
        const stale = mine.every((c) => c.seenTurn < view.turn);
        const dash = stale ? ` stroke-dasharray="${px(3)} ${px(3)}"` : "";
        const capital = mine.some((c) => c.capital);
        parts.push(ownerMarker(look.marker, system.x, system.y, r, color(empireId), px, dash, capital));
        if (mine.some((c) => c.blockaded)) parts.push(`<circle class="blockade" cx="${system.x}" cy="${system.y}" r="${r + px(9)}" stroke-width="${px(2)}" stroke-dasharray="${px(2)} ${px(4)}"/>`);
      });
      // The disc shows what is known about the system's worlds; a small core keeps the star's own color.
      parts.push(starMarker(look.star, system.x, system.y, starRadius, survey[system.survey]!, starType?.color ?? "#fff"));
      // Off limits for the selected fleet: dimmed.
      if (scene.blocked?.has(system.id)) parts.push(`<circle cx="${system.x}" cy="${system.y}" r="${starRadius + px(2)}" fill="#000" opacity="0.6"/>`);
      // A naval command's home: a flag above the star (fleets form there).
      if (view.commandHomes.includes(system.id)) {
        parts.push(`<text class="command-flag" x="${system.x}" y="${system.y - starRadius - px(4)}" font-size="${px(14)}" text-anchor="middle" fill="${myColor}">⚑</text>`);
      }
      if (scene.commandSites?.has(system.id)) {
        parts.push(`<circle class="selected-ring" cx="${system.x}" cy="${system.y}" r="${starRadius + px(16)}" stroke="${myColor}" stroke-width="${px(2)}" stroke-dasharray="${px(5)} ${px(3)}"/>`);
      }
      // Outposts: small squares left of the star (filled: combat, hollow: mining, ringed: supply depot).
      system.outposts.forEach((o, i) => {
        const size = px(7);
        const ox = system.x - starRadius - px(12) - i * px(10);
        const oy = system.y - size / 2;
        const fill = o.kind === "combat" ? color(o.empireId) : "none";
        parts.push(`<rect x="${ox - size / 2}" y="${oy}" width="${size}" height="${size}" fill="${fill}" stroke="${color(o.empireId)}" stroke-width="${px(1.5)}"/>`);
        if (o.depot) parts.push(`<rect x="${ox - size / 2 - px(3)}" y="${oy - px(3)}" width="${size + px(6)}" height="${size + px(6)}" fill="none" stroke="${color(o.empireId)}" stroke-width="${px(1)}"/>`);
      });
      if (system.id === scene.selectedSystem) {
        parts.push(`<circle class="selected-ring" cx="${system.x}" cy="${system.y}" r="${starRadius + px(11)}" stroke-width="${px(1.5)}" stroke-dasharray="${px(4)} ${px(4)}"/>`);
      }
    }

    // Fleets: their flagship's pixel sprite beside the star (or on the lane), stacked when several share a spot.
    this.markers = [];
    const stacks = new Map<string, number>();
    const ordered = [...view.fleets].sort((a, b) => Number(b.own) - Number(a.own) || a.id - b.id);
    for (const fleet of ordered) {
      const key = `${Math.round(fleet.x)},${Math.round(fleet.y)}`;
      const index = stacks.get(key) ?? 0;
      stacks.set(key, index + 1);
      const inSystem = fleet.position.progress === 0;
      const fx = fleet.x + (inSystem ? starRadius + px(14) : 0) + index * px(22);
      const fy = fleet.y - (inSystem ? starRadius + px(6) : 0);
      this.markers.push({ id: fleet.id, x: fx, y: fy, own: fleet.own });
      const selected = fleet.id === scene.selectedFleet;
      const stale = fleet.seenTurn < view.turn;
      const species = view.empires[fleet.empireId]?.species;
      const art = shipArt(this.pack, fleet.hull, species);
      // About 1.6 screen pixels per sprite pixel: an escort is ~16px wide, a dreadnought ~40px.
      const pixel = px(selected ? 2 : 1.6);
      const fade = stale ? ' opacity="0.45"' : "";
      let width: number;
      let size: number;
      if (art) {
        // Vector ships: the same footprint as the pixel ships, drawn from the faction's art.
        width = artWidth(fleet.hull) * pixel * 1.6;
        const k = width / ART_BOX.w;
        size = (ART_BOX.h * k) / 2;
        if (selected) parts.push(`<circle class="selected-ring" cx="${fx}" cy="${fy}" r="${width / 2 + px(6)}" stroke-width="${px(1.5)}" stroke-dasharray="${px(3)} ${px(3)}"/>`);
        parts.push(artMarkup(art, color(fleet.empireId), `translate(${fx - width / 2 - ART_BOX.x * k} ${fy - size - ART_BOX.y * k}) scale(${k})`, fade));
      } else {
        const sprite = hullSprite(this.pack, fleet.hull, species);
        const dims = spriteSize(sprite);
        width = dims.width * pixel;
        size = (dims.height * pixel) / 2;
        if (selected) parts.push(`<circle class="selected-ring" cx="${fx}" cy="${fy}" r="${width / 2 + px(6)}" stroke-width="${px(1.5)}" stroke-dasharray="${px(3)} ${px(3)}"/>`);
        parts.push(spriteMarkup(sprite, color(fleet.empireId), fx - width / 2, fy - size, pixel, fade));
      }
      // Formed fleets (in a naval command) fly a small pennant; groups don't.
      if (fleet.formed) {
        const top = fy - size - px(3);
        parts.push(`<path d="M${fx} ${top} l0 ${-px(9)} l${px(7)} ${px(3)} l${-px(7)} ${px(3)}" fill="${color(fleet.empireId)}" stroke="${color(fleet.empireId)}" stroke-width="${px(1)}"/>`);
      }
      if (fleet.own && fleet.holding) parts.push(`<circle cx="${fx}" cy="${fy + size + px(4)}" r="${px(2)}" fill="${color(fleet.empireId)}"/>`);
      if (fleet.ships > 1) parts.push(`<text class="fleet-count" x="${fx + size * 0.9}" y="${fy - size * 0.6}" font-size="${px(10)}">${fleet.ships}</text>`);
      if (fleet.own && fleet.supply === 0) parts.push(`<circle class="dry" cx="${fx}" cy="${fy}" r="${px(12)}" stroke-width="${px(1.5)}"/>`);
    }

    parts.push(this.renderLabels(scene, starRadius));
    this.svg.innerHTML = parts.join("");
  }

  private starfieldCache: { key: string; markup: string } | null = null;

  /** A faint backdrop of distant stars, fixed per galaxy (decoration only, not game state). */
  private starfield(): string {
    const key = `${this.galaxyKey}|${this.bounds.minX},${this.bounds.minY},${this.bounds.maxX},${this.bounds.maxY}`;
    if (this.starfieldCache?.key === key) return this.starfieldCache.markup;
    let seed = 0;
    for (let i = 0; i < this.galaxyKey.length; i++) seed = (seed * 31 + this.galaxyKey.charCodeAt(i)) >>> 0;
    const next = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const { minX, minY, maxX, maxY } = this.bounds;
    const w = maxX - minX;
    const h = maxY - minY;
    const dots: string[] = [];
    for (let i = 0; i < 260; i++) {
      const x = minX - w * 0.5 + next() * w * 2;
      const y = minY - h * 0.5 + next() * h * 2;
      const r = next() < 0.85 ? 1.5 : 3;
      dots.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${r}" height="${r}" opacity="${(0.25 + next() * 0.5).toFixed(2)}"/>`);
    }
    const markup = `<g class="starfield" shape-rendering="crispEdges">${dots.join("")}</g>`;
    this.starfieldCache = { key, markup };
    return markup;
  }


  /** The map's look: the theme's (Classic, Star Trek, Star Wars), or your faction's own where it has one. */
  private mapLook(view: EmpireView): MapLook {
    const species = view.empires[view.viewerId]?.species;
    const custom = species ? this.pack.factions[species]?.ui.style : undefined;
    return LOOKS[custom ?? this.pack.presentation.style] ?? LOOKS.classic!;
  }

  /** Where a radar-style map centres its rings: your capital (as last known), else the middle of the galaxy. */
  private radarCenter(view: EmpireView): { x: number; y: number } {
    const home = view.systems.find((sys) => sys.colonies.some((c) => c.capital && c.empireId === view.viewerId));
    if (home) return { x: home.x, y: home.y };
    return { x: (this.bounds.minX + this.bounds.maxX) / 2, y: (this.bounds.minY + this.bounds.maxY) / 2 };
  }

  private gridCache: { key: string; markup: string } | null = null;

  /**
   * The chart grid behind the galaxy, in world units, fixed per galaxy (decoration only): Star Trek's numbered
   * sector grid, Star Wars' navicomputer hex grid, and the custom factions' grids (Borg lattice, radar rings,
   * Klingon triangles, the Empire's fine grid, Mandalorian hatching).
   */
  private themeGrid(look: MapLook, center: { x: number; y: number }): string {
    const key = `${look.grid}|${Math.round(center.x)},${Math.round(center.y)}|${this.galaxyKey}|${this.bounds.minX},${this.bounds.minY},${this.bounds.maxX},${this.bounds.maxY}`;
    if (this.gridCache?.key === key) return this.gridCache.markup;
    const { minX, minY, maxX, maxY } = this.bounds;
    const pad = GRID;
    const x0 = Math.floor((minX - pad * 2) / GRID) * GRID;
    const y0 = Math.floor((minY - pad * 2) / GRID) * GRID;
    const x1 = maxX + pad * 2;
    const y1 = maxY + pad * 2;
    const out: string[] = [];
    const lines = (step: number, major: number) => {
      const minor: string[] = [];
      const majors: string[] = [];
      for (let x = x0, i = 0; x <= x1; x += step, i++) (i % major === 0 ? majors : minor).push(`M${x},${y0}V${y1}`);
      for (let y = y0, i = 0; y <= y1; y += step, i++) (i % major === 0 ? majors : minor).push(`M${x0},${y}H${x1}`);
      return `<path class="grid-minor" d="${minor.join("")}"/><path class="grid-major" d="${majors.join("")}"/>`;
    };
    if (look.grid === "sector") {
      out.push(`<g class="sector-grid">`);
      for (let x = x0; x <= x1; x += GRID) out.push(`<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}"/>`);
      for (let y = y0; y <= y1; y += GRID) out.push(`<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`);
      out.push(`</g><g class="sector-numbers" font-size="${GRID * 0.09}">`);
      for (let x = x0, i = 0; x < x1; x += GRID, i++) {
        for (let y = y0, j = 0; y < y1; y += GRID, j++) out.push(`<text x="${x + GRID * 0.05}" y="${y + GRID * 0.12}">${21400 + i * 10 + j}</text>`);
      }
      out.push(`</g>`);
    } else if (look.grid === "hex") {
      const r = GRID / 4;
      const w = r * Math.sqrt(3);
      const corners = [0, 1, 2, 3, 4, 5].map((k) => [r * Math.cos((Math.PI / 3) * k + Math.PI / 6), r * Math.sin((Math.PI / 3) * k + Math.PI / 6)] as const);
      const cells: string[] = [];
      for (let row = 0, cy = y0; cy <= y1; row++, cy += r * 1.5) {
        for (let cx = x0 + (row % 2) * (w / 2); cx <= x1; cx += w) {
          cells.push(`M${corners.map(([dx, dy]) => `${(cx + dx).toFixed(1)},${(cy + dy).toFixed(1)}`).join("L")}z`);
        }
      }
      out.push(`<path class="hex-grid" d="${cells.join("")}"/>`);
    } else if (look.grid === "cubes") {
      out.push(lines(GRID / 8, 4));
    } else if (look.grid === "fine") {
      out.push(lines(GRID / 10, 5));
    } else if (look.grid === "radar") {
      const reach = Math.max(x1 - x0, y1 - y0);
      const rings: string[] = [];
      for (let r = GRID / 2; r < reach; r += GRID / 2) rings.push(`M${(center.x - r).toFixed(1)},${center.y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`);
      const spokes: string[] = [];
      for (let k = 0; k < 12; k++) {
        const a = (Math.PI / 6) * k;
        spokes.push(`M${center.x},${center.y}L${(center.x + reach * Math.cos(a)).toFixed(1)},${(center.y + reach * Math.sin(a)).toFixed(1)}`);
      }
      out.push(`<path class="grid-minor" d="${spokes.join("")}"/><path class="grid-major" d="${rings.join("")}"/>`);
    } else if (look.grid === "triangles") {
      const step = GRID / 3;
      const h = step * Math.sqrt(3);
      const d: string[] = [];
      for (let x = x0 - (y1 - y0); x <= x1 + (y1 - y0); x += step) {
        d.push(`M${x.toFixed(1)},${y0}L${(x + ((y1 - y0) * step) / h).toFixed(1)},${y1}`);
        d.push(`M${x.toFixed(1)},${y0}L${(x - ((y1 - y0) * step) / h).toFixed(1)},${y1}`);
      }
      const across: string[] = [];
      for (let y = y0; y <= y1; y += h / 2) across.push(`M${x0},${y.toFixed(1)}H${x1}`);
      out.push(`<path class="grid-minor" d="${d.join("")}"/><path class="grid-major" d="${across.join("")}"/>`);
    } else if (look.grid === "hatch") {
      const step = GRID / 12;
      const d: string[] = [];
      for (let x = x0; x <= x1 + (y1 - y0); x += step) d.push(`M${x.toFixed(1)},${y0}L${(x - (y1 - y0)).toFixed(1)},${y1}`);
      out.push(`<path class="grid-minor" d="${d.join("")}"/>`);
    }
    const markup = out.join("");
    this.gridCache = { key, markup };
    return markup;
  }

  /**
   * Star names, placed greedily by importance and skipped where they would
   * overlap a name already placed. Zooming in makes room for more.
   */
  private renderLabels(scene: MapScene, starRadius: number): string {
    const s = this.scale();
    const fontSize = 12 * s;
    const { view } = scene;
    const look = this.mapLook(view);
    const charted = view.systems.length;
    const fleetSystems = new Set(view.fleets.filter((f) => f.own).map((f) => f.position.systemId));
    const destinations = new Set(scene.preview?.route.slice(-1) ?? []);
    const priority = (id: SystemId) => {
      const system = view.systems[id]!;
      if (id === scene.selectedSystem || destinations.has(id)) return 0;
      if (system.colonies.length > 0) return 1;
      if (fleetSystems.has(id)) return 2;
      if (system.explored) return 3;
      return 4;
    };
    const order = view.systems.filter((sys) => sys.charted).map((sys) => sys.id).sort((a, b) => priority(a) - priority(b) || a - b);
    const placed: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const out: string[] = [];
    for (const id of order) {
      const system = view.systems[id]!;
      const code = labelCode(look.code, id, charted);
      const width = (system.name.length + code.length) * fontSize * (look.code === "none" ? 0.58 : 0.62);
      // The theme maps' brackets sit further out than Classic's rings, so their names sit lower.
      const top = system.y + starRadius + (look.grid === "stars" ? 3 : 9) * s;
      const box = { x1: system.x - width / 2, y1: top, x2: system.x + width / 2, y2: top + fontSize * 1.1 };
      const forced = priority(id) === 0;
      if (!forced && placed.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) continue;
      placed.push(box);
      const opacity = system.explored ? 1 : 0.55;
      const mine = system.colonies.some((c) => c.empireId === view.viewerId);
      const theirs = !mine && system.colonies.length > 0;
      const cls = `star-label${mine ? " own" : theirs ? " foe" : ""}`;
      const codeSpan = code ? `<tspan class="nav-code" font-size="${fontSize * 0.75}">${code}</tspan>` : "";
      out.push(`<text class="${cls}" x="${system.x}" y="${top + fontSize * 0.9}" font-size="${fontSize}" opacity="${opacity}">${escapeXml(system.name)}${codeSpan}</text>`);
      const note = scene.annotations?.get(id);
      if (note) {
        out.push(`<text class="star-note" x="${system.x}" y="${top + fontSize * 2}" font-size="${fontSize * 0.85}" fill="${note.color}">${escapeXml(note.text)}</text>`);
        placed.push({ x1: box.x1, y1: box.y2, x2: box.x2, y2: box.y2 + fontSize });
      }
    }
    return out.join("");
  }
}

/** World units between chart grid lines (two minimum star distances), and the reach of a Star Trek territory wash. */
const GRID = 220;
const TERRITORY = 95;

type Grid = "stars" | "sector" | "hex" | "cubes" | "radar" | "triangles" | "fine" | "hatch";
type StarShape = "disc" | "square" | "cube" | "diamond" | "triangle" | "hex";
type Marker = "rings" | "arcs" | "corners" | "squares" | "wings" | "trefoil" | "diamond" | "gapring" | "tvisor";
type Code = "none" | "nav" | "borg" | "cis" | "short";

/** How a map is drawn: grid, star shape, the mark around an empire's worlds, label codes, territory and lanes. */
interface MapLook {
  grid: Grid;
  star: StarShape;
  marker: Marker;
  code: Code;
  territory: boolean;
  laneDots: boolean;
}

/** Map looks by theme style, and by faction style for the factions with their own interface. */
const LOOKS: Record<string, MapLook> = {
  classic: { grid: "stars", star: "disc", marker: "rings", code: "none", territory: false, laneDots: false },
  trek: { grid: "sector", star: "disc", marker: "arcs", code: "none", territory: true, laneDots: false },
  starwars: { grid: "hex", star: "square", marker: "corners", code: "nav", territory: false, laneDots: true },
  borg: { grid: "cubes", star: "cube", marker: "squares", code: "borg", territory: false, laneDots: false },
  romulan: { grid: "radar", star: "diamond", marker: "wings", code: "none", territory: true, laneDots: false },
  klingon: { grid: "triangles", star: "triangle", marker: "trefoil", code: "none", territory: true, laneDots: false },
  empire: { grid: "fine", star: "square", marker: "diamond", code: "short", territory: false, laneDots: false },
  separatist: { grid: "radar", star: "disc", marker: "gapring", code: "cis", territory: false, laneDots: false },
  mandalore: { grid: "hatch", star: "hex", marker: "tvisor", code: "none", territory: false, laneDots: false },
};

/**
 * Codes after star names, fixed per system id: navicomputer codes ("// 07-42"), Borg designations ("7/64"),
 * Separatist codes ("CIS-9"), Imperial sector numbers ("07").
 */
function labelCode(code: Code, id: number, systems: number): string {
  if (code === "nav") return ` // ${String(id + 3).padStart(2, "0")}-${((id * 37) % 90) + 10}`;
  if (code === "borg") return ` ${id + 1}/${systems}`;
  if (code === "cis") return ` CIS-${id + 2}`;
  if (code === "short") return ` ${String(id).padStart(2, "0")}`;
  return "";
}

/** A star: the survey colour (what is known about its worlds) as the shape, the star's own colour at the core. */
function starMarker(shape: StarShape, x: number, y: number, r: number, fill: string, core: string): string {
  const poly = (pts: [number, number][]) => pts.map(([px, py]) => `${(x + px).toFixed(1)},${(y + py).toFixed(1)}`).join(" ");
  const k = r * 0.38;
  switch (shape) {
    case "square":
      return `<rect x="${x - r * 0.8}" y="${y - r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" fill="${fill}"/><rect x="${x - r * 0.32}" y="${y - r * 0.32}" width="${r * 0.64}" height="${r * 0.64}" fill="${core}"/>`;
    case "cube":
      return `<rect x="${x - r * 0.85}" y="${y - r * 0.85}" width="${r * 1.7}" height="${r * 1.7}" fill="${fill}"/><rect x="${x - r * 0.55}" y="${y - r * 0.55}" width="${r * 1.1}" height="${r * 1.1}" fill="none" stroke="#000" stroke-width="${r * 0.14}"/><rect x="${x - r * 0.22}" y="${y - r * 0.22}" width="${r * 0.44}" height="${r * 0.44}" fill="${core}"/>`;
    case "diamond":
      return `<polygon points="${poly([[0, -r * 1.15], [r * 1.15, 0], [0, r * 1.15], [-r * 1.15, 0]])}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${k}" fill="${core}"/>`;
    case "triangle":
      return `<polygon points="${poly([[0, -r * 1.25], [r * 1.1, r * 0.75], [-r * 1.1, r * 0.75]])}" fill="${fill}"/><circle cx="${x}" cy="${y + r * 0.08}" r="${k}" fill="${core}"/>`;
    case "hex":
      return `<polygon points="${poly([0, 1, 2, 3, 4, 5].map((i) => [r * 1.05 * Math.cos((Math.PI / 3) * i), r * 1.05 * Math.sin((Math.PI / 3) * i)] as [number, number]))}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${k}" fill="${core}"/>`;
    default:
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${k}" fill="${core}"/>`;
  }
}

/**
 * An empire's mark around a system it has colonies in: rings (Classic), LCARS brackets (Star Trek), corner brackets
 * (Star Wars), and the custom factions' marks. Capitals get a heavier mark.
 */
function ownerMarker(kind: Marker, x: number, y: number, r: number, stroke: string, px: (n: number) => number, dash: string, capital: boolean): string {
  const w = px(capital ? 3 : 2);
  const path = (d: string, width = w) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
  switch (kind) {
    case "arcs": {
      const gap = r * 0.35;
      return path(`M${x - r},${y - gap} A${r},${r} 0 0 1 ${x + r},${y - gap} M${x - r},${y + gap} A${r},${r} 0 0 0 ${x + r},${y + gap}`, px(capital ? 3.5 : 2.5));
    }
    case "corners": {
      const c = r * 0.45;
      const d = `M${x - r},${y - r + c}V${y - r}H${x - r + c}M${x + r - c},${y - r}H${x + r}V${y - r + c}M${x + r},${y + r - c}V${y + r}H${x + r - c}M${x - r + c},${y + r}H${x - r}V${y + r - c}`;
      return path(d) + (capital ? `<rect x="${x - r - px(4)}" y="${y - r - px(4)}" width="${2 * r + px(8)}" height="${2 * r + px(8)}" fill="none" stroke="${stroke}" stroke-width="${px(0.8)}"${dash}/>` : "");
    }
    case "squares":
      return path(`M${x - r},${y - r}H${x + r}V${y + r}H${x - r}z`) + (capital ? path(`M${x - r - px(5)},${y - r - px(5)}H${x + r + px(5)}V${y + r + px(5)}H${x - r - px(5)}z`, px(1)) : "");
    case "wings":
      return path(`M${x - r * 0.3},${y - r} Q${x - r * 1.6},${y} ${x - r * 0.3},${y + r} M${x + r * 0.3},${y - r} Q${x + r * 1.6},${y} ${x + r * 0.3},${y + r}`);
    case "trefoil": {
      const k = r * 1.25;
      const d = `M${x},${y - k}L${(x + k * 0.866).toFixed(1)},${(y + k * 0.5).toFixed(1)}L${(x - k * 0.866).toFixed(1)},${(y + k * 0.5).toFixed(1)}z`;
      return path(d) + (capital ? path(`M${x},${y + k * 1.15}L${(x - k * 0.99).toFixed(1)},${(y - k * 0.57).toFixed(1)}L${(x + k * 0.99).toFixed(1)},${(y - k * 0.57).toFixed(1)}z`, px(1)) : "");
    }
    case "diamond": {
      const k = r * 1.2;
      return path(`M${x},${y - k}L${x + k},${y}L${x},${y + k}L${x - k},${y}z`) + (capital ? path(`M${x},${y - k - px(5)}L${x + k + px(5)},${y}L${x},${y + k + px(5)}L${x - k - px(5)},${y}z`, px(1)) : "");
    }
    case "gapring": {
      const a0 = (35 * Math.PI) / 180;
      const a1 = (325 * Math.PI) / 180;
      return path(`M${(x + r * Math.cos(a0)).toFixed(1)},${(y + r * Math.sin(a0)).toFixed(1)}A${r},${r} 0 1 1 ${(x + r * Math.cos(a1)).toFixed(1)},${(y + r * Math.sin(a1)).toFixed(1)}`, px(capital ? 3.5 : 2.5));
    }
    case "tvisor":
      return path(`M${x - r},${y - r}H${x + r}M${x},${y - r}V${y + r * 0.2}M${x - r},${y + r}H${x - r * 0.4}M${x + r * 0.4},${y + r}H${x + r}`);
    default: {
      const ring = `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${px(2.5)}"${dash}/>`;
      return capital ? ring + `<circle cx="${x}" cy="${y}" r="${r + px(4)}" fill="none" stroke="${stroke}" stroke-width="${px(1)}"${dash}/>` : ring;
    }
  }
}

function escapeXml(text: string): string {
  return text.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
}
