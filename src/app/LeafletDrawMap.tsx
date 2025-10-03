"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const FeatureGroup = dynamic(() => import("react-leaflet").then((mod) => mod.FeatureGroup), { ssr: false });
const EditControl = dynamic(() => import("react-leaflet-draw").then((mod) => mod.EditControl), { ssr: false });

type GeoJSONFeature = {
  type: "Feature";
  geometry: { type: "Polygon" | "MultiPolygon"; coordinates: any };
  properties: Record<string, unknown>;
};

export default function LeafletDrawMap({ onArea }: { onArea: (feature: GeoJSONFeature | null) => void }) {
  const featureGroupRef = useRef<any | null>(null);
  const mapRef = useRef<any | null>(null);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mapRef.current && featureGroupRef.current) setReady(true);
  }, []);

  // Load Leaflet/Draw only on client and fix default icon paths in Next
  useEffect(() => {
    let isActive = true;
    (async () => {
      if (typeof window === "undefined") return;
      try {
        const Lmod = await import("leaflet");
        await import("leaflet-draw");
        if (!isActive) return;
        const iconRetinaUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png";
        const iconUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";
        const shadowUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png";
        (Lmod as any).Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });
      } catch {}
    })();
    return () => { isActive = false; };
  }, []);

  if (!mounted) {
    return (
      <div className="relative h-72 rounded-xl overflow-hidden border border-white/20 flex items-center justify-center">
        <div className="text-white/60">Loading map...</div>
      </div>
    );
  }

  return (
    <div className="relative h-72 rounded-xl overflow-hidden border border-white/20">
      <MapContainer
        ref={(instance) => (mapRef.current = instance as any)}
        center={[20, 0]}
        zoom={2}
        className="h-full w-full"
        attributionControl={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FeatureGroup ref={(fg) => (featureGroupRef.current = fg as any)}>
          <EditControl
            position="topleft"
            onCreated={(e: any) => {
              // keep one shape
              featureGroupRef.current?.clearLayers();
              featureGroupRef.current?.addLayer(e.layer);
              const gj = e.layer.toGeoJSON();
              onArea({ type: "Feature", geometry: gj.geometry, properties: {} });
            }}
            onEdited={() => {
              const layers = featureGroupRef.current?.getLayers() ?? [];
              if (layers.length === 0) return onArea(null);
              const gj = (layers[0] as any).toGeoJSON();
              onArea({ type: "Feature", geometry: gj.geometry, properties: {} });
            }}
            onDeleted={() => onArea(null)}
            draw={{
              polyline: false,
              circle: false,
              circlemarker: false,
              marker: false,
              polygon: { allowIntersection: false, showArea: true },
              rectangle: true,
            }}
          />
        </FeatureGroup>
      </MapContainer>
      <div className="absolute top-2 left-2 text-xs text-white/80 bg-black/30 px-2 py-1 rounded">Use toolbar to draw area</div>
    </div>
  );
}


