import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Polygon,
  Polyline,
  Circle,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import type { LeafletMouseEvent } from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { useMapStore } from '../services/mapStore';
import { useDrawing } from '../hooks/useDrawing';
import { MAP_CONFIG, DRAWING_STYLES } from '../config/map';
import type { Coordinates, MapFeature } from '../types';

/**
 * Component that handles map click events and drawing logic.
 * This is a child of MapContainer to access map events.
 */
const DrawingHandler: React.FC = () => {
  const map = useMap();
  const {
    activeTool,
    isDrawing,
    drawingPoints,
    startDrawing,
    addDrawingPoint,
    cancelDrawing,
    finishDrawing,
  } = useMapStore();

  const { createPolygon, createRectangle, createCircle, createLineString } = useDrawing();

  // State for preview while drawing
  const [previewPoint, setPreviewPoint] = useState<Coordinates | null>(null);

  // Reference to track if we're in a double-click
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickRef = useRef<number>(0);

  /**
   * Handle completing the current drawing based on active tool.
   * Called on double-click for polygon/linestring, or second click for rect/circle.
   */
  const completeDrawing = useCallback(() => {
    const points = finishDrawing();
    setPreviewPoint(null);

    switch (activeTool) {
      case 'polygon':
        createPolygon(points);
        break;
      case 'rectangle':
        if (points.length >= 2) {
          createRectangle(points[0], points[1]);
        }
        break;
      case 'circle':
        if (points.length >= 2) {
          createCircle(points[0], points[1]);
        }
        break;
      case 'linestring':
        createLineString(points);
        break;
    }
  }, [activeTool, finishDrawing, createPolygon, createRectangle, createCircle, createLineString]);

  /**
   * Handle single click on the map.
   * Adds points for drawing or starts a new drawing.
   */
  const handleClick = useCallback(
    (e: LeafletMouseEvent) => {
      if (!activeTool) return;

      const coords: Coordinates = [e.latlng.lng, e.latlng.lat];
      const now = Date.now();

      // Check for double-click (within 300ms)
      if (now - lastClickRef.current < 300) {
        // Clear the pending single-click handler
        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
        }
        
        // Handle double-click to complete drawing for polygon/linestring
        if (
          isDrawing &&
          (activeTool === 'polygon' || activeTool === 'linestring') &&
          drawingPoints.length >= 2
        ) {
          completeDrawing();
        }
        lastClickRef.current = 0;
        return;
      }

      lastClickRef.current = now;

      // Use timeout to distinguish single from double click
      clickTimeoutRef.current = setTimeout(() => {
        clickTimeoutRef.current = null;

        if (!isDrawing) {
          // Start new drawing
          startDrawing();
          addDrawingPoint(coords);
        } else {
          // Add point to current drawing
          addDrawingPoint(coords);

          // For rectangle and circle, complete on second point
          if (
            (activeTool === 'rectangle' || activeTool === 'circle') &&
            drawingPoints.length >= 1
          ) {
            // Need to wait for state to update, so we'll complete on next tick
            setTimeout(() => completeDrawing(), 0);
          }
        }
      }, 150);
    },
    [
      activeTool,
      isDrawing,
      drawingPoints,
      startDrawing,
      addDrawingPoint,
      completeDrawing,
    ]
  );

  /**
   * Handle mouse move for preview rendering.
   */
  const handleMouseMove = useCallback(
    (e: LeafletMouseEvent) => {
      if (isDrawing && activeTool) {
        setPreviewPoint([e.latlng.lng, e.latlng.lat]);
      }
    },
    [isDrawing, activeTool]
  );

  // Map event handlers
  useMapEvents({
    click: handleClick,
    mousemove: handleMouseMove,
  });

  // Handle escape key to cancel drawing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawing) {
        cancelDrawing();
        setPreviewPoint(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawing, cancelDrawing]);

  // Change cursor based on active tool
  useEffect(() => {
    const container = map.getContainer();
    if (activeTool) {
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = '';
    }
    return () => {
      container.style.cursor = '';
    };
  }, [activeTool, map]);

  // Render drawing preview
  const renderPreview = () => {
    if (!isDrawing || !previewPoint || drawingPoints.length === 0) {
      return null;
    }

    // Convert coordinates to [lat, lng] for Leaflet
    const toLatLng = (coord: Coordinates): [number, number] => [coord[1], coord[0]];

    switch (activeTool) {
      case 'polygon': {
        // Show polygon preview with all points + preview point
        const previewCoords = [...drawingPoints, previewPoint].map(toLatLng);
        return (
          <Polygon
            positions={previewCoords}
            pathOptions={DRAWING_STYLES.drawing}
          />
        );
      }

      case 'rectangle': {
        // Show rectangle preview from first point to preview point
        const [lng1, lat1] = drawingPoints[0];
        const [lng2, lat2] = previewPoint;
        const rectCoords: [number, number][] = [
          [lat1, lng1],
          [lat1, lng2],
          [lat2, lng2],
          [lat2, lng1],
        ];
        return (
          <Polygon positions={rectCoords} pathOptions={DRAWING_STYLES.drawing} />
        );
      }

      case 'circle': {
        // Show circle preview from center to edge point
        const center = drawingPoints[0];
        // Calculate radius in meters
        const dx = previewPoint[0] - center[0];
        const dy = previewPoint[1] - center[1];
        // Approximate conversion: at equator, 1 degree ≈ 111km
        const latFactor = 111000;
        const lngFactor = 111000 * Math.cos((center[1] * Math.PI) / 180);
        const radius = Math.sqrt(
          Math.pow(dx * lngFactor, 2) + Math.pow(dy * latFactor, 2)
        );
        return (
          <Circle
            center={toLatLng(center)}
            radius={radius}
            pathOptions={DRAWING_STYLES.drawing}
          />
        );
      }

      case 'linestring': {
        // Show line preview with all points + preview point
        const lineCoords = [...drawingPoints, previewPoint].map(toLatLng);
        return (
          <Polyline positions={lineCoords} pathOptions={DRAWING_STYLES.drawing} />
        );
      }

      default:
        return null;
    }
  };

  // Also render the current drawing points (before completion)
  const renderDrawingPoints = () => {
    if (!isDrawing || drawingPoints.length === 0) {
      return null;
    }

    const toLatLng = (coord: Coordinates): [number, number] => [coord[1], coord[0]];

    // Show the points collected so far (without preview)
    if (activeTool === 'polygon' && drawingPoints.length >= 2) {
      return (
        <Polyline
          positions={drawingPoints.map(toLatLng)}
          pathOptions={{ ...DRAWING_STYLES.drawing, fill: false }}
        />
      );
    }

    if (activeTool === 'linestring' && drawingPoints.length >= 2) {
      return (
        <Polyline
          positions={drawingPoints.map(toLatLng)}
          pathOptions={DRAWING_STYLES.drawing}
        />
      );
    }

    return null;
  };

  return (
    <>
      {renderDrawingPoints()}
      {renderPreview()}
    </>
  );
};

/**
 * Component that renders all completed features on the map.
 */
const FeatureRenderer: React.FC = () => {
  const { features, removeFeature } = useMapStore();

  /**
   * Convert GeoJSON coordinates [lng, lat] to Leaflet [lat, lng].
   */
  const toLatLng = (coord: Coordinates): [number, number] => [coord[1], coord[0]];

  /**
   * Render a single feature based on its type.
   */
  const renderFeature = (feature: MapFeature) => {
    const { id, shapeType } = feature.properties;

    // Handle click on feature to delete
    const handleClick = () => {
      // Could add a confirmation or selection state here
      // For now, we'll just show the feature is clickable via highlight
    };

    const handleContextMenu = (e: LeafletMouseEvent) => {
      e.originalEvent.preventDefault();
      // Right-click to delete
      if (window.confirm('Delete this feature?')) {
        removeFeature(id);
      }
    };

    if (shapeType === 'linestring' && feature.geometry.type === 'LineString') {
      const positions = (feature.geometry.coordinates as Coordinates[]).map(toLatLng);
      return (
        <Polyline
          key={id}
          positions={positions}
          pathOptions={DRAWING_STYLES.linestring}
          eventHandlers={{
            click: handleClick,
            contextmenu: handleContextMenu,
          }}
        />
      );
    }

    // All other shapes are polygons
    if (feature.geometry.type === 'Polygon') {
      const positions = (feature.geometry.coordinates[0] as Coordinates[]).map(toLatLng);
      return (
        <Polygon
          key={id}
          positions={positions}
          pathOptions={DRAWING_STYLES.completed}
          eventHandlers={{
            click: handleClick,
            contextmenu: handleContextMenu,
          }}
        />
      );
    }

    return null;
  };

  return <>{features.map(renderFeature)}</>;
};

/**
 * Main MapView component.
 * Renders the OpenStreetMap with drawing capabilities.
 */
export const MapView: React.FC = () => {
  return (
    <div className="map-container">
      <MapContainer
        center={MAP_CONFIG.defaultCenter}
        zoom={MAP_CONFIG.defaultZoom}
        minZoom={MAP_CONFIG.minZoom}
        maxZoom={MAP_CONFIG.maxZoom}
        style={{ height: '100%', width: '100%' }}
        // Enable smooth zooming
        zoomSnap={0.5}
        zoomDelta={0.5}
        wheelPxPerZoomLevel={100}
      >
        <TileLayer url={MAP_CONFIG.tileUrl} attribution={MAP_CONFIG.attribution} />
        <FeatureRenderer />
        <DrawingHandler />
      </MapContainer>
    </div>
  );
};
