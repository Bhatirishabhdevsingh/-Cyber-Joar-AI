import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import * as turf from '@turf/turf';
import type { Polygon, LineString } from 'geojson';
import { useMapStore } from '../services/mapStore';
import { circleToPolygon } from '../utils/geometry';
import type { MapFeature, Coordinates, ShapeType } from '../types';

/**
 * Custom hook for managing drawing operations.
 * Provides functions to create different shape types from coordinates.
 */
export function useDrawing() {
  const { addFeature, showMessage, activeTool } = useMapStore();

  /**
   * Create a polygon feature from an array of coordinates.
   * The polygon will be automatically closed.
   */
  const createPolygon = useCallback(
    (coordinates: Coordinates[]): void => {
      if (coordinates.length < 3) {
        showMessage('A polygon requires at least 3 points', 'warning');
        return;
      }

      // Close the polygon if not already closed
      const closed = [...coordinates];
      if (
        closed[0][0] !== closed[closed.length - 1][0] ||
        closed[0][1] !== closed[closed.length - 1][1]
      ) {
        closed.push(closed[0]);
      }

      const feature: MapFeature = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [closed],
        } as Polygon,
        properties: {
          id: uuidv4(),
          shapeType: 'polygon',
          createdAt: new Date().toISOString(),
        },
      };

      const result = addFeature(feature);
      if (!result.success && result.message) {
        showMessage(result.message, 'error');
      } else if (result.message) {
        showMessage(result.message, 'info');
      }
    },
    [addFeature, showMessage]
  );

  /**
   * Create a rectangle feature from two corner points.
   */
  const createRectangle = useCallback(
    (corner1: Coordinates, corner2: Coordinates): void => {
      const [lng1, lat1] = corner1;
      const [lng2, lat2] = corner2;

      // Create rectangle coordinates
      const coordinates: Coordinates[] = [
        [lng1, lat1],
        [lng2, lat1],
        [lng2, lat2],
        [lng1, lat2],
        [lng1, lat1], // Close the ring
      ];

      const feature: MapFeature = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [coordinates],
        } as Polygon,
        properties: {
          id: uuidv4(),
          shapeType: 'rectangle',
          createdAt: new Date().toISOString(),
        },
      };

      const result = addFeature(feature);
      if (!result.success && result.message) {
        showMessage(result.message, 'error');
      } else if (result.message) {
        showMessage(result.message, 'info');
      }
    },
    [addFeature, showMessage]
  );

  /**
   * Create a circle feature from center and edge point.
   * The circle is stored as a polygon approximation with center/radius in properties.
   */
  const createCircle = useCallback(
    (center: Coordinates, edgePoint: Coordinates): void => {
      // Calculate radius using Turf.js distance (returns kilometers)
      const radiusKm = turf.distance(
        turf.point(center),
        turf.point(edgePoint),
        { units: 'kilometers' }
      );
      const radiusMeters = radiusKm * 1000;

      if (radiusMeters < 1) {
        showMessage('Circle radius is too small', 'warning');
        return;
      }

      // Create polygon approximation for the circle
      const circlePolygon = circleToPolygon(center, radiusMeters);

      const feature: MapFeature = {
        type: 'Feature',
        geometry: circlePolygon.geometry,
        properties: {
          id: uuidv4(),
          shapeType: 'circle',
          createdAt: new Date().toISOString(),
          center: center,
          radius: radiusMeters,
        },
      };

      const result = addFeature(feature);
      if (!result.success && result.message) {
        showMessage(result.message, 'error');
      } else if (result.message) {
        showMessage(result.message, 'info');
      }
    },
    [addFeature, showMessage]
  );

  /**
   * Create a LineString feature from an array of coordinates.
   * LineStrings are excluded from overlap rules.
   */
  const createLineString = useCallback(
    (coordinates: Coordinates[]): void => {
      if (coordinates.length < 2) {
        showMessage('A line requires at least 2 points', 'warning');
        return;
      }

      const feature: MapFeature = {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: coordinates,
        } as LineString,
        properties: {
          id: uuidv4(),
          shapeType: 'linestring',
          createdAt: new Date().toISOString(),
        },
      };

      const result = addFeature(feature);
      if (!result.success && result.message) {
        showMessage(result.message, 'error');
      } else if (result.message) {
        showMessage(result.message, 'info');
      }
    },
    [addFeature, showMessage]
  );

  /**
   * Get the minimum points required for the active tool.
   */
  const getMinPoints = useCallback((tool: ShapeType | null): number => {
    switch (tool) {
      case 'polygon':
        return 3;
      case 'rectangle':
        return 2;
      case 'circle':
        return 2;
      case 'linestring':
        return 2;
      default:
        return 0;
    }
  }, []);

  /**
   * Check if we have enough points to complete the current shape.
   */
  const canComplete = useCallback(
    (points: Coordinates[]): boolean => {
      return points.length >= getMinPoints(activeTool);
    },
    [activeTool, getMinPoints]
  );

  return {
    createPolygon,
    createRectangle,
    createCircle,
    createLineString,
    getMinPoints,
    canComplete,
  };
}
