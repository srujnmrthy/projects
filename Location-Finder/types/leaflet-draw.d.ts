// src/types/leaflet-draw.d.ts
import * as L from 'leaflet';

declare module 'leaflet-draw' {
  // Extension for the L namespace to include Draw-related types
  namespace L {
    namespace Draw {
      // Define the Event enumeration
      enum Event {
        CREATED = 'draw:created',
        EDITED = 'draw:edited',
        DELETED = 'draw:deleted',
        DRAWSTART = 'draw:drawstart',
        DRAWSTOP = 'draw:drawstop',
        DRAWVERTEX = 'draw:drawvertex',
        EDITSTART = 'draw:editstart',
        EDITMOVE = 'draw:editmove',
        EDITRESIZE = 'draw:editresize',
        EDITVERTEX = 'draw:editvertex',
        EDITSTOP = 'draw:editstop',
        DELETESTART = 'draw:deletestart',
        DELETESTOP = 'draw:deletestop'
      }

      // Define Draw options interfaces
      interface DrawOptions {
        polyline?: PolylineOptions;
        polygon?: PolygonOptions;
        rectangle?: RectangleOptions;
        circle?: CircleOptions;
        marker?: MarkerOptions;
        circlemarker?: CircleMarkerOptions;
      }

      interface PolylineOptions {
        allowIntersection?: boolean;
        drawError?: {
          color?: string;
          timeout?: number;
          message?: string;
        };
        guidelineDistance?: number;
        maxGuideLineLength?: number;
        shapeOptions?: L.PolylineOptions;
        metric?: boolean;
        feet?: boolean;
        nautic?: boolean;
        showLength?: boolean;
        zIndexOffset?: number;
        factor?: number;
        maxPoints?: number;
      }

      interface PolygonOptions {
        allowIntersection?: boolean;
        showArea?: boolean;
        showLength?: boolean;
        drawError?: {
          color?: string;
          timeout?: number;
          message?: string;
        };
        shapeOptions?: L.PolylineOptions;
        vertices?: {
          radius?: number;
          color?: string;
          fillColor?: string;
          weight?: number;
          opacity?: number;
          fillOpacity?: number;
        };
      }

      interface RectangleOptions {
        shapeOptions?: L.PathOptions;
        showArea?: boolean;
        metric?: boolean;
      }

      interface CircleOptions {
        shapeOptions?: L.PathOptions;
        showRadius?: boolean;
        metric?: boolean;
        feet?: boolean;
        nautic?: boolean;
      }

      interface MarkerOptions {
        icon?: L.Icon;
        repeatMode?: boolean;
        zIndexOffset?: number;
      }

      interface CircleMarkerOptions {
        stroke?: boolean;
        color?: string;
        weight?: number;
        opacity?: number;
        fill?: boolean;
        fillColor?: string;
        fillOpacity?: number;
        clickable?: boolean;
        radius?: number;
        zIndexOffset?: number;
        repeatMode?: boolean;
      }

      // Define Edit options interfaces
      interface EditOptions {
        featureGroup: L.FeatureGroup;
        edit?: EditHandlerOptions;
        remove?: boolean;
      }

      interface EditHandlerOptions {
        selectedPathOptions?: L.PathOptions;
        vertices?: {
          radius?: number;
          color?: string;
          fillColor?: string;
          weight?: number;
          opacity?: number;
          fillOpacity?: number;
        };
      }

      // Define DrawConstructorOptions
      interface DrawConstructorOptions {
        position?: L.ControlPosition;
        draw?: DrawOptions | false;
        edit?: EditOptions | false;
      }
    }

    // Define the Draw control class
    class Draw extends L.Control {
      constructor(options?: Draw.DrawConstructorOptions);

      initialize(options?: Draw.DrawConstructorOptions): void;
      addHooks(): void;
      removeHooks(): void;
      setOptions(options: Draw.DrawConstructorOptions): void;
    }

    // Define event interfaces
    interface DrawCreatedEvent extends L.LeafletEvent {
      layer: L.Layer;
      layerType: string;
    }

    interface DrawEditedEvent extends L.LeafletEvent {
      layers: L.LayerGroup;
    }

    interface DrawDeletedEvent extends L.LeafletEvent {
      layers: L.LayerGroup;
    }
  }
}

// Add Draw class to Control namespace
declare module 'leaflet' {
  namespace Control {
    class Draw extends L.Draw {}
  }
}