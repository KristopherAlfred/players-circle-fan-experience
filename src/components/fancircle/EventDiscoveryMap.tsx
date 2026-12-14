import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";

declare global {
  interface Window { __fanCircleMapsReady?: () => void; }
}

let mapsPromise: Promise<void> | null = null;

export function loadGoogleMaps() {
  if (window.google?.maps) return Promise.resolve();
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise<void>((resolve, reject) => {
    const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
    if (!key || !channel) {
      reject(new Error("Google Maps browser configuration is unavailable."));
      return;
    }
    window.__fanCircleMapsReady = () => {
      resolve();
      delete window.__fanCircleMapsReady;
    };
    const script = document.createElement("script");
    const params = new URLSearchParams({ key, loading: "async", callback: "__fanCircleMapsReady", channel, language: "en", region: "US" });
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.dataset.fancircleMaps = "true";
    script.onerror = () => {
      delete window.__fanCircleMapsReady;
      reject(new Error("Google Maps could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return mapsPromise;
}

const bubbleCache = new Map<string, string>();
/** Draws a glass "bubble" pin: round event photo, glossy ring and a pointer tail. */
function bubbleIcon(image: string, selected: boolean): Promise<string> {
  const key = `${image}|${selected}`;
  const cached = bubbleCache.get(key);
  if (cached) return Promise.resolve(cached);
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const scale = 2, d = 56, tail = 12, w = d * scale, h = (d + tail) * scale;
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(image);
      const r = w / 2, ring = 4 * scale;
      ctx.shadowColor = selected ? "rgba(229,30,42,.75)" : "rgba(0,0,0,.6)"; ctx.shadowBlur = 10 * scale;
      ctx.fillStyle = selected ? "#e51e2a" : "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.arc(r, r, r - 2 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r - 8 * scale, w - 8 * scale); ctx.lineTo(r, h - 1); ctx.lineTo(r + 8 * scale, w - 8 * scale); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save(); ctx.beginPath(); ctx.arc(r, r, r - 2 * scale - ring, 0, Math.PI * 2); ctx.clip();
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, w, w);
      const gloss = ctx.createLinearGradient(0, 0, 0, w); gloss.addColorStop(0, "rgba(255,255,255,.35)"); gloss.addColorStop(.45, "rgba(255,255,255,0)");
      ctx.fillStyle = gloss; ctx.fillRect(0, 0, w, w); ctx.restore();
      const url = canvas.toDataURL("image/png"); bubbleCache.set(key, url); resolve(url);
    };
    img.onerror = () => resolve(image);
    img.src = image;
  });
}

export const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#101114" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#101114" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#85858f" }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#2b2b31" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#25262b" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#17181c" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#9a9aa3" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#090b10" }] },
];

async function applyBubble(marker: google.maps.Marker, image: string, selected: boolean) {
  const url = await bubbleIcon(image, selected);
  const size = selected ? 58 : 46;
  marker.setIcon({ url, scaledSize: new google.maps.Size(size, size * 68 / 56), anchor: new google.maps.Point(size / 2, size * 68 / 56) });
}

export function EventDiscoveryMap({ events, selectedId, onSelect }: { events: DiscoveryEvent[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const eventsRef = useRef(events);
  const selectRef = useRef(onSelect);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  eventsRef.current = events;
  selectRef.current = onSelect;
  const eventKey = events.map(event => `${event.id}:${event.location?.lat}:${event.location?.lng}`).join("|");

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    if (!container) return;
    setStatus("loading");
    void loadGoogleMaps().then(() => {
      if (!active) return;
      const mappable = eventsRef.current.filter(event => event.location);
      if (!mappable.length) {
        setStatus("error");
        return;
      }
      const first = mappable[0]?.location;
      if (!first) return;
      const map = new google.maps.Map(container, {
        center: first,
        zoom: mappable.length === 1 ? 11 : 4,
        clickableIcons: false,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: "greedy",
        styles: DARK_MAP_STYLES,
        internalUsageAttributionIds: ["gmp_git_agentskills_v1"],
      });
      mapRef.current = map;
      const bounds = new google.maps.LatLngBounds();
      markersRef.current = mappable.map(event => {
        const position = event.location;
        if (!position) throw new Error("Mappable event missing position");
        bounds.extend(position);
        const marker = new google.maps.Marker({
          map,
          position,
          title: `${event.title} · ${event.city} · sample location`,
          zIndex: event.id === selectedId ? 20 : 10,
        });
        marker.set("fcEventId", event.id);
        void applyBubble(marker, event.image, event.id === selectedId);
        marker.addListener("click", () => {
          selectRef.current(event.id);
          map.panTo(position);
        });
        return marker;
      });
      if (mappable.length > 1) map.fitBounds(bounds, 36);
      setStatus("ready");
    }).catch(() => { if (active) setStatus("error"); });

    return () => {
      active = false;
      markersRef.current.forEach(marker => {
        google.maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
      });
      markersRef.current = [];
      mapRef.current = null;
    };
  }, [eventKey]);

  useEffect(() => {
    markersRef.current.forEach(marker => { const id = marker.get("fcEventId") as string; const ev = eventsRef.current.find(e => e.id === id); if (ev) { void applyBubble(marker, ev.image, id === selectedId); marker.setZIndex(id === selectedId ? 20 : 10); } });
    const selected = eventsRef.current.find(event => event.id === selectedId);
    if (selected?.location && mapRef.current) mapRef.current.panTo(selected.location);
  }, [selectedId]);

  return <div className="fc-discovery-map-shell">
    <div ref={containerRef} className="fc-discovery-map-canvas" role="region" aria-label="Interactive map of sample event city locations" />
    {status === "loading" && <div className="fc-discovery-map-message"><span className="fc-discovery-map-spinner" /><strong>Opening the event map…</strong></div>}
    {status === "error" && <div className="fc-discovery-map-message"><MapPin /><strong>Map view is unavailable</strong><p>Use List to browse the same sample events.</p></div>}
  </div>;
}
