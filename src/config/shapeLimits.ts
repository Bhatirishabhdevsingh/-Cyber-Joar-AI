import type { ShapeLimits } from '../types';

/**
 * Configuration for maximum number of shapes allowed per type.
 * Modify these values to change the limits - they are not hardcoded in components.
 */
export const SHAPE_LIMITS: ShapeLimits = {
  polygon: 10,
  rectangle: 10,
  circle: 5,
  linestring: 15,
};

/**
 * Get the maximum count for a specific shape type
 */
export function getShapeLimit(shapeType: keyof ShapeLimits): number {
  return SHAPE_LIMITS[shapeType];
}

/**
 * Check if a shape type has reached its limit
 */
export function isAtLimit(shapeType: keyof ShapeLimits, currentCount: number): boolean {
  return currentCount >= SHAPE_LIMITS[shapeType];
}
