import type { FeatureCollection } from 'geojson';
import type { MapFeature } from '../types';

/**
 * Export features as a GeoJSON FeatureCollection.
 * Each feature includes its geometry and properties (shape type, id, etc.)
 * 
 * @param features - Array of map features to export
 * @returns GeoJSON FeatureCollection
 */
export function exportToGeoJSON(features: MapFeature[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: features.map((feature) => ({
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        id: feature.properties.id,
        shapeType: feature.properties.shapeType,
        createdAt: feature.properties.createdAt,
        // Include circle-specific properties if present
        ...(feature.properties.center && { center: feature.properties.center }),
        ...(feature.properties.radius && { radius: feature.properties.radius }),
      },
    })),
  };
}

/**
 * Download GeoJSON as a file.
 * Creates a blob and triggers a download in the browser.
 * 
 * @param features - Array of map features to export
 * @param filename - Name for the downloaded file (default: 'map-features.geojson')
 */
export function downloadGeoJSON(
  features: MapFeature[],
  filename: string = 'map-features.geojson'
): void {
  const geojson = exportToGeoJSON(features);
  const blob = new Blob([JSON.stringify(geojson, null, 2)], {
    type: 'application/geo+json',
  });
  
  // Create download link and trigger click
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
