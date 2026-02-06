import React from 'react';
import { useMapStore } from '../services/mapStore';
import { downloadGeoJSON } from '../services/exportService';
import { SHAPE_LIMITS } from '../config/shapeLimits';
import type { ShapeType } from '../types';

/**
 * Tool button configuration
 */
interface ToolConfig {
  type: ShapeType;
  label: string;
  icon: string;
  description: string;
}

const TOOLS: ToolConfig[] = [
  {
    type: 'polygon',
    label: 'Polygon',
    icon: '⬡',
    description: 'Click to add points, double-click to finish',
  },
  {
    type: 'rectangle',
    label: 'Rectangle',
    icon: '▭',
    description: 'Click and drag to draw',
  },
  {
    type: 'circle',
    label: 'Circle',
    icon: '○',
    description: 'Click center, then click to set radius',
  },
  {
    type: 'linestring',
    label: 'Line',
    icon: '╱',
    description: 'Click to add points, double-click to finish',
  },
];

/**
 * Toolbar component - provides drawing tools and actions.
 * Displayed as a side panel with inline controls (no modals).
 */
export const Toolbar: React.FC = () => {
  const {
    activeTool,
    setActiveTool,
    features,
    getFeatureCount,
    canAddFeature,
    clearAllFeatures,
    isDrawing,
    cancelDrawing,
  } = useMapStore();

  const handleToolClick = (tool: ShapeType) => {
    if (activeTool === tool) {
      // Deselect if clicking the active tool
      setActiveTool(null);
    } else {
      setActiveTool(tool);
    }
  };

  const handleExport = () => {
    if (features.length === 0) {
      return;
    }
    downloadGeoJSON(features);
  };

  const handleClear = () => {
    if (features.length === 0) {
      return;
    }
    clearAllFeatures();
  };

  return (
    <div className="toolbar">
      <div className="toolbar-header">
        <h2>Drawing Tools</h2>
        {activeTool && (
          <span className="active-tool-hint">
            {TOOLS.find((t) => t.type === activeTool)?.description}
          </span>
        )}
      </div>

      <div className="tool-buttons">
        {TOOLS.map((tool) => {
          const count = getFeatureCount(tool.type);
          const limit = SHAPE_LIMITS[tool.type];
          const isActive = activeTool === tool.type;
          const isDisabled = !canAddFeature(tool.type);

          return (
            <button
              key={tool.type}
              className={`tool-button ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''}`}
              onClick={() => handleToolClick(tool.type)}
              disabled={isDisabled}
              title={isDisabled ? `Limit reached (${limit})` : tool.description}
            >
              <span className="tool-icon">{tool.icon}</span>
              <span className="tool-label">{tool.label}</span>
              <span className="tool-count">
                {count}/{limit}
              </span>
            </button>
          );
        })}
      </div>

      {isDrawing && (
        <div className="drawing-controls">
          <button className="cancel-button" onClick={cancelDrawing}>
            Cancel Drawing (Esc)
          </button>
        </div>
      )}

      <div className="toolbar-actions">
        <button
          className="action-button export-button"
          onClick={handleExport}
          disabled={features.length === 0}
        >
          📤 Export GeoJSON
        </button>

        <button
          className="action-button clear-button"
          onClick={handleClear}
          disabled={features.length === 0}
        >
          🗑️ Clear All
        </button>
      </div>

      <div className="toolbar-footer">
        <p className="feature-count">
          Total features: <strong>{features.length}</strong>
        </p>
        <div className="instructions">
          <h3>Instructions</h3>
          <ul>
            <li>Select a tool and click on the map to draw</li>
            <li>Double-click to finish polygons and lines</li>
            <li>Press Escape to cancel drawing</li>
            <li>Shapes cannot overlap (auto-trimmed)</li>
            <li>Lines can cross any shape freely</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
