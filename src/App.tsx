import React from 'react';
import { MapView } from './components/MapView';
import { Toolbar } from './components/Toolbar';
import { Messages } from './components/Messages';
import './App.css';

/**
 * Main App component for the Interactive Mapping Application.
 * 
 * Features:
 * - OpenStreetMap base layer with smooth zooming and panning
 * - Drawing tools: Polygon, Rectangle, Circle, LineString
 * - Auto-trim for overlapping polygon-based shapes
 * - LineStrings excluded from overlap rules
 * - Configurable limits per shape type
 * - GeoJSON export
 */
const App: React.FC = () => {
  return (
    <div className="app">
      <Toolbar />
      <MapView />
      <Messages />
    </div>
  );
};

export default App;
