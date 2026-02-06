import * as turf from '@turf/turf';
import type { Feature, Polygon, MultiPolygon, Position } from 'geojson';
import type { MapFeature, Coordinates } from '../types';

/**
 * Convert a circle to a polygon approximation for geometric operations.
 * Circles are stored with center and radius, but we need polygons for Turf.js operations.
 * 
 * @param center - Circle center as [lng, lat]
 * @param radiusMeters - Circle radius in meters
 * @param steps - Number of points to approximate the circle (default: 64)
 * @returns A polygon approximating the circle
 */
export function circleToPolygon(
  center: [number, number],
  radiusMeters: number,
  steps: number = 64
): Feature<Polygon> {
  // Turf.js circle expects radius in kilometers
  return turf.circle(center, radiusMeters / 1000, { steps, units: 'kilometers' });
}

/**
 * Create a rectangle polygon from two corner points.
 * 
 * @param corner1 - First corner [lng, lat]
 * @param corner2 - Opposite corner [lng, lat]
 * @returns A polygon representing the rectangle
 */
export function createRectangle(
  corner1: Coordinates,
  corner2: Coordinates
): Feature<Polygon> {
  const [lng1, lat1] = corner1;
  const [lng2, lat2] = corner2;
  
  // Create rectangle coordinates (closed ring)
  const coordinates: Position[] = [
    [lng1, lat1],
    [lng2, lat1],
    [lng2, lat2],
    [lng1, lat2],
    [lng1, lat1], // Close the ring
  ];
  
  return turf.polygon([coordinates]);
}

/**
 * Get the polygon geometry from a MapFeature.
 * Handles circles by converting them to polygon approximations.
 * 
 * @param feature - The map feature to get polygon geometry from
 * @returns A polygon feature, or null if the feature is a LineString
 */
export function getPolygonGeometry(feature: MapFeature): Feature<Polygon> | null {
  // LineStrings don't have polygon geometry
  if (feature.geometry.type === 'LineString') {
    return null;
  }
  
  // If it's a circle (stored as Point with radius), convert to polygon
  if (feature.properties.shapeType === 'circle' && feature.properties.center && feature.properties.radius) {
    return circleToPolygon(feature.properties.center, feature.properties.radius);
  }
  
  // Otherwise, it's already a polygon
  if (feature.geometry.type === 'Polygon') {
    return feature as Feature<Polygon>;
  }
  
  return null;
}

/**
 * Check if two polygon-based features overlap.
 * LineStrings are excluded from overlap checks.
 * 
 * @param feature1 - First feature
 * @param feature2 - Second feature
 * @returns true if features overlap, false otherwise
 */
export function checkOverlap(feature1: MapFeature, feature2: MapFeature): boolean {
  const poly1 = getPolygonGeometry(feature1);
  const poly2 = getPolygonGeometry(feature2);
  
  // If either feature doesn't have polygon geometry (e.g., LineString), no overlap
  if (!poly1 || !poly2) {
    return false;
  }
  
  try {
    // Use booleanOverlap to check if polygons share area
    // Also check intersects for edge cases
    return turf.booleanOverlap(poly1, poly2) || 
           turf.booleanIntersects(poly1, poly2);
  } catch {
    // If geometric operation fails, assume no overlap
    return false;
  }
}

/**
 * Check if feature1 fully contains/encloses feature2.
 * This is used to block creation of shapes that would fully enclose existing shapes.
 * 
 * @param container - The potentially containing feature
 * @param contained - The potentially contained feature
 * @returns true if container fully encloses contained
 */
export function checkFullyEncloses(container: MapFeature, contained: MapFeature): boolean {
  const containerPoly = getPolygonGeometry(container);
  const containedPoly = getPolygonGeometry(contained);
  
  if (!containerPoly || !containedPoly) {
    return false;
  }
  
  try {
    // booleanContains returns true if the first geometry completely contains the second
    return turf.booleanContains(containerPoly, containedPoly);
  } catch {
    return false;
  }
}

/**
 * Check if any existing feature would be fully enclosed by a new shape.
 * 
 * @param newFeature - The new feature being added
 * @param existingFeatures - Array of existing features to check against
 * @returns The first feature that would be fully enclosed, or null if none
 */
export function findEnclosedFeature(
  newFeature: MapFeature,
  existingFeatures: MapFeature[]
): MapFeature | null {
  // Only check polygon-based shapes
  const newPoly = getPolygonGeometry(newFeature);
  if (!newPoly) {
    return null;
  }
  
  for (const existing of existingFeatures) {
    // Skip LineStrings - they're excluded from overlap rules
    if (existing.properties.shapeType === 'linestring') {
      continue;
    }
    
    if (checkFullyEncloses(newFeature, existing)) {
      return existing;
    }
  }
  
  return null;
}

/**
 * Trim a new polygon by subtracting all overlapping areas from existing polygons.
 * This is the core function for the auto-trim behavior.
 * 
 * Algorithm:
 * 1. Start with the new polygon
 * 2. For each existing polygon-based feature, compute the difference
 * 3. The result is the new polygon with all overlapping areas removed
 * 
 * @param newFeature - The new feature to trim
 * @param existingFeatures - Array of existing features to subtract from the new one
 * @returns The trimmed feature, or null if nothing remains after trimming
 */
export function trimOverlappingAreas(
  newFeature: MapFeature,
  existingFeatures: MapFeature[]
): MapFeature | null {
  const newPoly = getPolygonGeometry(newFeature);
  
  // LineStrings don't need trimming - they're excluded from overlap rules
  if (!newPoly || newFeature.properties.shapeType === 'linestring') {
    return newFeature;
  }
  
  let resultGeometry: Feature<Polygon | MultiPolygon> | null = newPoly;
  
  // Iterate through existing features and subtract their areas
  for (const existing of existingFeatures) {
    // Skip LineStrings
    if (existing.properties.shapeType === 'linestring') {
      continue;
    }
    
    const existingPoly = getPolygonGeometry(existing);
    if (!existingPoly || !resultGeometry) {
      continue;
    }
    
    try {
      // Check if there's any intersection first
      if (!turf.booleanIntersects(resultGeometry, existingPoly)) {
        continue;
      }
      
      // Compute the difference: new polygon minus existing polygon
      const difference = turf.difference(
        turf.featureCollection([resultGeometry, existingPoly])
      );
      
      if (!difference) {
        // If difference is null, the new shape was completely covered
        return null;
      }
      
      resultGeometry = difference;
    } catch {
      // If operation fails, continue with current geometry
      continue;
    }
  }
  
  if (!resultGeometry) {
    return null;
  }
  
  // Handle MultiPolygon result - take the largest polygon
  // This can happen when trimming creates multiple disconnected pieces
  let finalPolygon: Feature<Polygon>;
  
  if (resultGeometry.geometry.type === 'MultiPolygon') {
    // Find the largest polygon by area
    const polygons = resultGeometry.geometry.coordinates.map((coords) => 
      turf.polygon(coords)
    );
    
    if (polygons.length === 0) {
      return null;
    }
    
    finalPolygon = polygons.reduce((largest, current) => 
      turf.area(current) > turf.area(largest) ? current : largest
    );
  } else {
    finalPolygon = resultGeometry as Feature<Polygon>;
  }
  
  // Check if the remaining area is too small (less than 1 square meter)
  if (turf.area(finalPolygon) < 1) {
    return null;
  }
  
  // Return the trimmed feature with original properties
  return {
    type: 'Feature',
    geometry: finalPolygon.geometry,
    properties: newFeature.properties,
  };
}

/**
 * Calculate the area of a polygon feature in square meters.
 * 
 * @param feature - The feature to calculate area for
 * @returns Area in square meters, or 0 for non-polygon features
 */
export function calculateArea(feature: MapFeature): number {
  const poly = getPolygonGeometry(feature);
  if (!poly) {
    return 0;
  }
  
  return turf.area(poly);
}

/**
 * Calculate the length of a LineString in meters.
 * 
 * @param feature - The LineString feature
 * @returns Length in meters, or 0 for non-LineString features
 */
export function calculateLength(feature: MapFeature): number {
  if (feature.geometry.type !== 'LineString') {
    return 0;
  }
  
  return turf.length(feature, { units: 'meters' });
}
