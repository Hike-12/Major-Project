"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapPoint } from "../types/map.types";
import { createCustomMarkerHtml } from "../utils/marker.utils";
import { formatDistance } from "../utils/geo.utils";
import { getEntityConfig } from "../utils/marker.utils";
import { IconAlertCircle, IconRefresh, IconLocation } from "@tabler/icons-react";

interface MapContainerProps {
  points: MapPoint[];
  selectedPointId: string | null;
  onSelectPoint: (point: MapPoint | null) => void;
  mapCenter?: { latitude: number; longitude: number; zoom: number };
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}

export function MapContainer({
  points,
  selectedPointId,
  onSelectPoint,
  mapCenter,
  isLoading = false,
  isError = false,
  error,
  onRetry,
}: MapContainerProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersGroupRef = useRef<LayerGroup | null>(null);
  const initialCenterRef = useRef(mapCenter);
  const [isLeafletReady, setIsLeafletReady] = useState(false);

  // 1. Initialize Leaflet Map Instance on mount
  useEffect(() => {
    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const container = containerRef.current;
      if (!container || mapInstanceRef.current) return;

      const L = await import("leaflet");

      if (!isMounted || !containerRef.current) return;

      // Clean up any stale leaflet container markings
      const existingContainer = container as HTMLDivElement & { _leaflet_id?: number };
      if (existingContainer._leaflet_id) {
        existingContainer._leaflet_id = undefined;
      }

      const initialLat = initialCenterRef.current?.latitude || 12.9716;
      const initialLng = initialCenterRef.current?.longitude || 77.5946;
      const initialZoom = initialCenterRef.current?.zoom || 12;

      const map = L.map(container, {
        center: [initialLat, initialLng],
        zoom: initialZoom,
        zoomControl: true,
      });

      // Add OpenStreetMap Tile Layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersGroupRef.current = markersGroup;
      mapInstanceRef.current = map;

      // Force recalculation of dimensions
      requestAnimationFrame(() => {
        map.invalidateSize();
      });

      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);

      setIsLeafletReady(true);
    }

    void initMap();

    return () => {
      isMounted = false;
      resizeObserver?.disconnect();
      setIsLeafletReady(false);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersGroupRef.current = null;
      }
    };
  }, []);

  // 2. Render Markers when points or selection change
  useEffect(() => {
    if (!isLeafletReady || !mapInstanceRef.current || !markersGroupRef.current) {
      return;
    }

    async function renderMarkers() {
      const L = await import("leaflet");
      const map = mapInstanceRef.current;
      const markersGroup = markersGroupRef.current;
      if (!map || !markersGroup) return;

      markersGroup.clearLayers();

      const bounds = L.latLngBounds([]);

      for (const point of points) {
        const isSelected = point.id === selectedPointId;
        const config = getEntityConfig(point.entityType);

        let mapLayer: L.Layer;
        let isPolygon = false;

        if (
          point.entityType === "SLUM" &&
          point.metadata.geometryMatchStatus === "EXACT_CLUSTER_ID_MATCH" &&
          point.metadata.geometry
        ) {
          isPolygon = true;
          mapLayer = L.geoJSON(
            point.metadata.geometry as unknown as import("geojson").GeoJsonObject,
            {
              style: {
                color: "#be123c",
                weight: 2,
                fillColor: "#e11d48",
                fillOpacity: 0.4,
              },
            },
          );
        } else {
          const customIcon = L.divIcon({
            html: createCustomMarkerHtml(
              point.entityType,
              isSelected,
              Boolean(point.isApproximateLocation),
            ),
            className: "custom-leaflet-marker",
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -36],
          });

          mapLayer = L.marker([point.latitude, point.longitude], {
            icon: customIcon,
            title: point.title,
          });
        }

        // Construct Rich Popup Content
        const popupHtml = `
          <div style="padding: 14px; width: 260px; font-family: system-ui, -apple-system, sans-serif;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">
              <span style="background: ${config.bg}; color: #fff; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 6px; border-radius: 9999px;">
                ${config.label}
              </span>
              ${
                point.distanceKm !== undefined
                  ? `<span style="font-size: 11px; color: #64748b; font-weight: 500;">${formatDistance(point.distanceKm)}</span>`
                  : ""
              }
            </div>
            <h4 style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; line-height: 1.3;">
              ${point.title}
            </h4>
            ${
              point.subtitle
                ? `<p style="font-size: 11px; color: #64748b; margin: 0 0 8px 0; line-height: 1.3;">${point.subtitle}</p>`
                : ""
            }
            ${
              point.isApproximateLocation
                ? `<div style="background: #fffbeb; border: 1px solid #fde68a; color: #b45309; padding: 4px 6px; border-radius: 4px; font-size: 10px; margin-bottom: 8px; font-weight: 500;">
                    🛡️ Neighborhood area (Location privacy-protected)
                  </div>`
                : ""
            }
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px; font-size: 11px; color: #475569; margin-bottom: 10px;">
              📍 ${point.addressSummary}
            </div>
            ${
              point.metadata.clusterId
                ? `
                <div style="margin-bottom: 10px; font-size: 11px; color: #334155; border-top: 1px solid #e2e8f0; padding-top: 6px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                    <span style="font-weight: 600;">Cluster ID:</span>
                    <span>${point.metadata.clusterId}</span>
                  </div>
                  ${
                    point.metadata.estimatedPopulation
                      ? `
                  <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                    <span style="font-weight: 600;">Est. Population:</span>
                    <span>${point.metadata.estimatedPopulation.toLocaleString()}</span>
                  </div>`
                      : ""
                  }
                  ${
                    point.metadata.areaSqM
                      ? `
                  <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                    <span style="color: #64748b;">Area:</span>
                    <span>${(point.metadata.areaSqM / 10000).toFixed(2)} ha</span>
                  </div>`
                      : ""
                  }
                  ${
                    point.metadata.estimatedSexRatio
                      ? `
                  <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                    <span style="color: #64748b;">Est. Sex Ratio:</span>
                    <span>${point.metadata.estimatedSexRatio}/1000</span>
                  </div>`
                      : ""
                  }
                  ${
                    point.metadata.populationWarning
                      ? `
                  <div style="font-size: 9px; color: #b45309; font-style: italic; margin-top: 4px; line-height: 1.2;">
                    ${point.metadata.populationWarning}
                  </div>`
                      : ""
                  }
                </div>`
                : ""
            }
            ${
              point.actionUrl
                ? `<a href="${point.actionUrl}" style="display: block; text-align: center; background: #2563eb; color: #ffffff; text-decoration: none; font-size: 11px; font-weight: 600; padding: 6px 10px; border-radius: 6px;">
                    View in Workspace &rarr;
                  </a>`
                : ""
            }
          </div>
        `;

        mapLayer.bindPopup(popupHtml, { maxWidth: 300 });

        mapLayer.on("click", () => {
          onSelectPoint(point);
        });

        markersGroup.addLayer(mapLayer);

        if (isPolygon) {
          bounds.extend((mapLayer as L.GeoJSON).getBounds());
        } else {
          bounds.extend([point.latitude, point.longitude]);
        }

        if (isSelected) {
          if (isPolygon) {
            // For GeoJSON layers, open popup on the center
            mapLayer.openPopup((mapLayer as L.GeoJSON).getBounds().getCenter());
          } else {
            mapLayer.openPopup();
          }
        }
      }

      // If initial render and we have multiple points, fit bounds
      if (points.length > 1 && !selectedPointId && bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      }
    }

    renderMarkers();
  }, [points, selectedPointId, isLeafletReady, onSelectPoint]);

  // 3. Pan to selected point or mapCenter change
  useEffect(() => {
    if (!mapInstanceRef.current || !mapCenter) return;
    mapInstanceRef.current.flyTo(
      [mapCenter.latitude, mapCenter.longitude],
      mapCenter.zoom,
      { duration: 0.8 },
    );
  }, [mapCenter]);

  // 4. Invalidate map size when loading finishes or window resizes
  useEffect(() => {
    if (!isLoading && mapInstanceRef.current) {
      requestAnimationFrame(() => {
        mapInstanceRef.current?.invalidateSize();
      });
    }
  }, [isLoading]);

  return (
    <div className="relative w-full h-full min-h-[420px] rounded-xl border border-border shadow-xs isolate">
      {/* Map DOM Element - ALWAYS MOUNTED so Leaflet has a persistent target */}
      <div ref={containerRef} className="w-full h-full min-h-[420px] rounded-xl" />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-background/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 space-y-3 rounded-xl pointer-events-auto">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-muted-foreground">
            Loading geospatial intelligence map...
          </p>
        </div>
      )}

      {/* Error Overlay */}
      {isError && (
        <div className="absolute inset-0 z-30 bg-background/95 flex flex-col items-center justify-center p-6 text-center space-y-3 rounded-xl pointer-events-auto">
          <IconAlertCircle className="w-10 h-10 text-destructive stroke-1" />
          <h4 className="text-sm font-semibold text-destructive">Map Failed to Load</h4>
          <p className="text-xs text-muted-foreground max-w-sm">
            {error?.message ||
              "Unable to render the map at this time. Please check your internet connection."}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-destructive text-destructive-foreground text-xs font-semibold hover:bg-destructive/90 transition-colors shadow-2xs"
            >
              <IconRefresh size={14} />
              <span>Retry Connection</span>
            </button>
          )}
        </div>
      )}

      {/* Recenter / Zoom Helpers */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (mapInstanceRef.current && points.length > 0) {
              import("leaflet").then((L) => {
                const b = L.latLngBounds(
                  points.map((p) => [p.latitude, p.longitude] as [number, number]),
                );
                if (b.isValid()) {
                  mapInstanceRef.current?.fitBounds(b, {
                    padding: [40, 40],
                    maxZoom: 14,
                  });
                }
              });
            }
          }}
          className="p-2 rounded-md bg-card/90 backdrop-blur-xs border border-border shadow-md hover:bg-muted text-foreground transition-all"
          title="Fit all markers in view"
        >
          <IconLocation size={18} />
        </button>
      </div>
    </div>
  );
}
