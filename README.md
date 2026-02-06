# Interactive Mapping Application

A React + TypeScript web application for drawing and managing geometric features on an interactive OpenStreetMap.

## Features

### Drawing Tools
- **Polygon**: Click to add vertices, double-click to complete
- **Rectangle**: Click first corner, click second corner to complete
- **Circle**: Click center, click edge to set radius
- **LineString**: Click to add points, double-click to complete

### Spatial Rules
- **Polygon-based shapes** (Polygon, Rectangle, Circle) cannot overlap
- When a new shape overlaps existing shapes, the overlapping area is **automatically trimmed**
- If a new shape would **fully enclose** an existing shape, the action is blocked with an error
- **LineStrings are excluded** from overlap rules - they can freely cross any shape

### Additional Features
- **GeoJSON Export**: Download all drawn features as a GeoJSON file
- **Configurable Limits**: Maximum counts per shape type (configured in `src/config/shapeLimits.ts`)
- **Smooth Map Interaction**: Pan and zoom with mouse/trackpad
- **Right-click to Delete**: Right-click on any feature to remove it

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
src/
├── components/          # React components
│   ├── MapView.tsx     # Main map with drawing handlers
│   ├── Toolbar.tsx     # Side panel with tools and actions
│   └── Messages.tsx    # Notification display
├── hooks/              # Custom React hooks
│   └── useDrawing.ts   # Drawing operation helpers
├── services/           # Business logic services
│   ├── mapStore.ts     # Zustand state management
│   └── exportService.ts # GeoJSON export functionality
├── utils/              # Utility functions
│   └── geometry.ts     # Turf.js geometry operations
├── config/             # Configuration files
│   ├── shapeLimits.ts  # Configurable max counts per shape
│   └── map.ts          # Map and style settings
├── types/              # TypeScript type definitions
│   └── index.ts        # Shared interfaces and types
└── App.tsx             # Main application component
```

## Configuration

### Shape Limits

Edit `src/config/shapeLimits.ts` to change the maximum number of shapes allowed per type:

```typescript
export const SHAPE_LIMITS: ShapeLimits = {
  polygon: 10,
  rectangle: 10,
  circle: 5,
  linestring: 15,
};
```

### Map Settings

Edit `src/config/map.ts` to change:
- Default center and zoom level
- OpenStreetMap tile URL
- Drawing and completed shape styles

## Technology Stack

- **React 19** with TypeScript
- **Vite** for build tooling
- **React-Leaflet** for map rendering
- **Turf.js** for geometry operations (overlap detection, trimming)
- **Zustand** for state management
- **OpenStreetMap** tiles (free, no API key required)

## Usage Tips

1. Select a drawing tool from the sidebar
2. Click on the map to start drawing
3. For polygons and lines: double-click to finish
4. For rectangles and circles: two clicks complete the shape
5. Press **Escape** to cancel the current drawing
6. **Right-click** on any shape to delete it
7. Use the **Export GeoJSON** button to download all features

## License

MIT
