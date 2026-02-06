import type { Feature, Polygon, LineString, Point } from 'geojson';

/**
 * Supported shape types for drawing on the map
 */
export type ShapeType = 'polygon' | 'rectangle' | 'circle' | 'linestring';

/**
 * Shape types that are subject to overlap constraints
 * LineStrings are excluded from overlap rules
 */
export type PolygonBasedShapeType = 'polygon' | 'rectangle' | 'circle';

/**
 * Properties attached to each drawn feature
 */
export interface FeatureProperties {
  id: string;
  shapeType: ShapeType;
  createdAt: string;
  // For circles, store center and radius for reconstruction
  center?: [number, number];
  radius?: number;
}

/**
 * A map feature with our custom properties
 */
export type MapFeature = Feature<Polygon | LineString | Point, FeatureProperties>;

/**
 * Drawing tool state
 */
export type DrawingTool = ShapeType | null;

/**
 * Error message with optional auto-dismiss
 */
export interface ErrorMessage {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'info';
}

/**
 * Configuration for shape limits
 */
export interface ShapeLimits {
  polygon: number;
  rectangle: number;
  circle: number;
  linestring: number;
}

/**
 * Coordinates for drawing operations
 */
export type Coordinates = [number, number];

/**
 * Drawing state during active drawing
 */
export interface DrawingState {
  isDrawing: boolean;
  currentPoints: Coordinates[];
  previewPoint: Coordinates | null;
}
