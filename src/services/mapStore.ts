import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { MapFeature, DrawingTool, ErrorMessage, ShapeType, Coordinates } from '../types';
import { SHAPE_LIMITS } from '../config/shapeLimits';
import { findEnclosedFeature, trimOverlappingAreas } from '../utils/geometry';

/**
 * State interface for the map store
 */
interface MapState {
  // All drawn features on the map
  features: MapFeature[];
  
  // Currently active drawing tool (null means no tool selected)
  activeTool: DrawingTool;
  
  // Current error/info messages to display
  messages: ErrorMessage[];
  
  // Drawing state
  isDrawing: boolean;
  drawingPoints: Coordinates[];
}

/**
 * Actions interface for the map store
 */
interface MapActions {
  // Tool management
  setActiveTool: (tool: DrawingTool) => void;
  
  // Feature management
  addFeature: (feature: MapFeature) => { success: boolean; message?: string };
  removeFeature: (featureId: string) => void;
  clearAllFeatures: () => void;
  
  // Drawing state management
  startDrawing: () => void;
  addDrawingPoint: (point: Coordinates) => void;
  cancelDrawing: () => void;
  finishDrawing: () => Coordinates[];
  
  // Message management
  showMessage: (message: string, type: ErrorMessage['type']) => void;
  dismissMessage: (messageId: string) => void;
  
  // Feature counts
  getFeatureCount: (shapeType: ShapeType) => number;
  canAddFeature: (shapeType: ShapeType) => boolean;
}

type MapStore = MapState & MapActions;

/**
 * Zustand store for managing map state.
 * Handles features, drawing tools, and messages.
 */
export const useMapStore = create<MapStore>((set, get) => ({
  // Initial state
  features: [],
  activeTool: null,
  messages: [],
  isDrawing: false,
  drawingPoints: [],

  /**
   * Set the active drawing tool
   */
  setActiveTool: (tool) => {
    // Cancel any ongoing drawing when switching tools
    if (get().isDrawing) {
      get().cancelDrawing();
    }
    set({ activeTool: tool });
  },

  /**
   * Add a new feature to the map.
   * Handles overlap detection, trimming, and enclosure blocking.
   * 
   * Returns success status and optional message for UI feedback.
   */
  addFeature: (feature) => {
    const state = get();
    const shapeType = feature.properties.shapeType;
    
    // Check if we've reached the limit for this shape type
    if (!state.canAddFeature(shapeType)) {
      const limit = SHAPE_LIMITS[shapeType];
      return {
        success: false,
        message: `Maximum limit of ${limit} ${shapeType}s reached`,
      };
    }
    
    // LineStrings bypass overlap rules entirely
    if (shapeType === 'linestring') {
      set({ features: [...state.features, feature] });
      return { success: true };
    }
    
    // Check if the new shape would fully enclose any existing shape
    // This is blocked per the requirements
    const enclosedFeature = findEnclosedFeature(feature, state.features);
    if (enclosedFeature) {
      return {
        success: false,
        message: `Cannot create shape: it would fully enclose an existing ${enclosedFeature.properties.shapeType}`,
      };
    }
    
    // Try to trim overlapping areas from the new shape
    const trimmedFeature = trimOverlappingAreas(feature, state.features);
    
    if (!trimmedFeature) {
      return {
        success: false,
        message: 'Cannot create shape: it would be completely covered by existing shapes',
      };
    }
    
    // Add the (possibly trimmed) feature
    set({ features: [...state.features, trimmedFeature] });
    
    // Check if trimming occurred
    const wasTrimmed = trimmedFeature.geometry !== feature.geometry;
    if (wasTrimmed) {
      return {
        success: true,
        message: 'Shape was trimmed to remove overlapping areas',
      };
    }
    
    return { success: true };
  },

  /**
   * Remove a feature by its ID
   */
  removeFeature: (featureId) => {
    set((state) => ({
      features: state.features.filter((f) => f.properties.id !== featureId),
    }));
  },

  /**
   * Clear all features from the map
   */
  clearAllFeatures: () => {
    set({ features: [] });
  },

  /**
   * Start a new drawing operation
   */
  startDrawing: () => {
    set({ isDrawing: true, drawingPoints: [] });
  },

  /**
   * Add a point to the current drawing
   */
  addDrawingPoint: (point) => {
    set((state) => ({
      drawingPoints: [...state.drawingPoints, point],
    }));
  },

  /**
   * Cancel the current drawing operation
   */
  cancelDrawing: () => {
    set({ isDrawing: false, drawingPoints: [] });
  },

  /**
   * Finish drawing and return the collected points
   */
  finishDrawing: () => {
    const points = get().drawingPoints;
    set({ isDrawing: false, drawingPoints: [] });
    return points;
  },

  /**
   * Show a message to the user
   */
  showMessage: (message, type) => {
    const id = uuidv4();
    set((state) => ({
      messages: [...state.messages, { id, message, type }],
    }));
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      get().dismissMessage(id);
    }, 5000);
  },

  /**
   * Dismiss a message
   */
  dismissMessage: (messageId) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== messageId),
    }));
  },

  /**
   * Get the count of features for a specific shape type
   */
  getFeatureCount: (shapeType) => {
    return get().features.filter((f) => f.properties.shapeType === shapeType).length;
  },

  /**
   * Check if a new feature of the given type can be added
   */
  canAddFeature: (shapeType) => {
    const currentCount = get().getFeatureCount(shapeType);
    return currentCount < SHAPE_LIMITS[shapeType];
  },
}));
