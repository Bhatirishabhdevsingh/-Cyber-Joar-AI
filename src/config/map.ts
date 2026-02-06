/**
 * Map configuration settings
 */
export const MAP_CONFIG = {
  // Default center (San Francisco)
  defaultCenter: [37.7749, -122.4194] as [number, number],
  
  // Default zoom level
  defaultZoom: 13,
  
  // Min/Max zoom levels
  minZoom: 2,
  maxZoom: 19,
  
  // OpenStreetMap tile URL
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  
  // Attribution for OpenStreetMap
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

/**
 * Drawing style configuration
 */
export const DRAWING_STYLES = {
  // Style for shapes being drawn
  drawing: {
    color: '#3388ff',
    weight: 2,
    opacity: 0.8,
    fillColor: '#3388ff',
    fillOpacity: 0.2,
    dashArray: '5, 5',
  },
  
  // Style for completed shapes
  completed: {
    color: '#2563eb',
    weight: 2,
    opacity: 1,
    fillColor: '#3b82f6',
    fillOpacity: 0.3,
  },
  
  // Style for LineStrings
  linestring: {
    color: '#dc2626',
    weight: 3,
    opacity: 1,
  },
  
  // Style for selected/hover shapes
  highlight: {
    color: '#f59e0b',
    weight: 3,
    opacity: 1,
    fillColor: '#fbbf24',
    fillOpacity: 0.4,
  },
};
