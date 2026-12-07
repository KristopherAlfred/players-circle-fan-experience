import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { DiscoveryEvent } from "@/lib/fancircle/eventDiscovery";

declare global {
  interface Window { __fanCircleMapsReady?: () => void; }
}

let mapsPromise: Promise<void> | null = null;

function loadGoogleMaps() {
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

const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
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
          icon: {
            url: event.image,
            scaledSize: new google.maps.Size(event.id === selectedId ? 52 : 43, event.id === selectedId ? 52 : 43),
            anchor: new google.maps.Point(event.id === selectedId ? 26 : 21.5, event.id === selectedId ? 26 : 21.5),
          },
        });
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
    const selected = eventsRef.current.find(event => event.id === selectedId);
    if (selected?.location && mapRef.current) mapRef.current.panTo(selected.location);
  }, [selectedId]);

  return <div className="fc-discovery-map-shell">
    <div ref={containerRef} className="fc-discovery-map-canvas" role="region" aria-label="Interactive map of sample event city locations" />
    {status === "loading" && <div className="fc-discovery-map-message"><span className="fc-discovery-map-spinner" /><strong>Opening the event map…</strong></div>}
    {status === "error" && <div className="fc-discovery-map-message"><MapPin /><strong>Map view is unavailable</strong><p>Use List to browse the same sample events.</p></div>}
  </div>;
}
