import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Clock, Navigation2 } from 'lucide-react';
import { Bus } from '../../types';
import { getStatusColor, simulateBusMovement } from '../../utils/mockData';
import { fetchGraphHopperRoute } from '../../utils/graphhopper';
import Map from '../common/Map';
import L from 'leaflet';
import { Marker } from 'react-leaflet';

interface BusTrackingProps {
  bus: Bus;
  onBack: () => void;
}

const BusTracking: React.FC<BusTrackingProps> = ({ bus: initialBus, onBack }) => {
  const [bus, setBus] = useState<Bus>(initialBus);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [preciseRoute, setPreciseRoute] = useState<Array<[number, number]> | null>(null);
  const [ghRoute, setGhRoute] = useState<Array<[number, number]> | null>(null);
  const DEBUG_GH = true; // set true to force static markers for debugging

  useEffect(() => {
    // Update current time every minute
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    // Simulate bus movement if it's on the way
    let movementInterval: NodeJS.Timeout | undefined;
    if (bus.currentStatus === 'On the Way') {
      movementInterval = simulateBusMovement(bus, setBus);
    }

    return () => {
      clearInterval(timeInterval);
      if (movementInterval) clearInterval(movementInterval);
    };
  }, [bus]);

  // fetch precise road route from GraphHopper when start/end change
  useEffect(() => {
    let mounted = true;
    const start = bus.startLocation && bus.startLocation.coordinates ? bus.startLocation.coordinates as [number, number] : null;
    const end = bus.endLocation && bus.endLocation.coordinates ? bus.endLocation.coordinates as [number, number] : null;
    const via = (bus.stops || []).map(s => (s && (s as any).coordinates) ? (s as any).coordinates as [number, number] : null).filter(Boolean) as [number, number][];
    if (!start || !end) return;
    // only fetch if we don't already have a route or want to refresh
    fetchGraphHopperRoute(start, end, via).then(route => {
      if (!mounted) return;
      setPreciseRoute(route);
    }).catch(err => {
      // ignore — we'll use the fallback route
      console.warn('GraphHopper route fetch failed:', err.message || err);
      setPreciseRoute(null);
    });

    return () => { mounted = false; };
  }, [bus.startLocation, bus.endLocation, bus.stops]);

  // --- Fetch a GraphHopper route between Coimbatore and Chennai on mount ---
  useEffect(() => {
    const coimbatore: [number, number] = [11.0168, 76.9558];
    const chennai: [number, number] = [13.0827, 80.2707];
    let mounted = true;
    // Debug: log full GH response and error so you can inspect in browser console
    fetchGraphHopperRoute(coimbatore, chennai, [])
      .then(route => {
        console.log('GraphHopper returned coords (Coimbatore->Chennai):', route);
        if (!mounted) return;
        setGhRoute(route);
      })
      .catch(err => {
        console.error('GraphHopper error (Coimbatore->Chennai):', err);
        if (mounted) setGhRoute(null);
      });

    return () => { mounted = false; };
  }, []);

  const getMapMarkers = () => {
    const markers: { position: [number, number]; popup: string; color?: string }[] = [];
    // If we have an explicit GH route for the test cities, show start/end markers for those
    if (ghRoute && ghRoute.length > 0) {
      const start = ghRoute[0];
      const end = ghRoute[ghRoute.length - 1];
      markers.push({ position: start, popup: `Coimbatore (GH Start)`, color: '#10B981' });
      markers.push({ position: end, popup: `Chennai (GH End)`, color: '#EF4444' });
      // We intentionally return only these markers when showing the GH test route
      return markers;
    }

    // Debug fallback: always show static test markers for Coimbatore + Chennai so we can verify Leaflet rendering
    if (DEBUG_GH && (!ghRoute || ghRoute.length === 0)) {
      markers.push({ position: [11.0168, 76.9558], popup: 'Coimbatore (debug)', color: '#10B981' });
      markers.push({ position: [13.0827, 80.2707], popup: 'Chennai (debug)', color: '#EF4444' });
      // continue to also add any bus markers below
    }
    if (bus.startLocation && bus.startLocation.coordinates) {
      markers.push({ position: bus.startLocation.coordinates as [number, number], popup: `Start: ${bus.startLocation.name}`, color: '#10B981' });
    }
    if (bus.endLocation && bus.endLocation.coordinates) {
      markers.push({ position: bus.endLocation.coordinates as [number, number], popup: `End: ${bus.endLocation.name}`, color: '#EF4444' });
    }

    // Add current position marker if bus is moving
    if (bus.currentStatus === 'On the Way' && bus.currentLocation) {
      markers.push({ position: bus.currentLocation, popup: `Bus ${bus.number} - Current Location`, color: '#3B82F6' });
    }

    // Add stop markers
    (bus.stops || []).forEach((stop, index) => {
      // stops might be plain objects for override; guard for coordinates
      const coords = (stop && (stop as any).coordinates) ? (stop as any).coordinates : stop;
      const name = (stop && (stop as any).name) ? (stop as any).name : `Stop ${index + 1}`;
      if (!coords) return;
      const stopId = (stop && (stop as any).id) ? (stop as any).id : null;
      if (bus.startLocation && stopId && stopId === bus.startLocation.id) return;
      if (bus.endLocation && stopId && stopId === bus.endLocation.id) return;
      markers.push({ position: coords as [number, number], popup: `Stop: ${name}`, color: '#8B5CF6' });
    });

    return markers;
  };

  // Build a fallback route from start -> stops -> end if other routes are not available
  const builtRoute = (() => {
    const startCoords = bus.startLocation && bus.startLocation.coordinates ? bus.startLocation.coordinates as [number, number] : null;
    const endCoords = bus.endLocation && bus.endLocation.coordinates ? bus.endLocation.coordinates as [number, number] : null;
    if (!startCoords || !endCoords) return [] as [number, number][];
    const stopsCoords = (bus.stops || []).map(s => (s && (s as any).coordinates) ? (s as any).coordinates : s).filter(Boolean) as [number, number][];
    return [startCoords, ...stopsCoords, endCoords];
  })();

  const routeToUse = (ghRoute && ghRoute.length > 0) ? ghRoute : ((preciseRoute && preciseRoute.length > 0) ? preciseRoute : ((bus.route && bus.route.length > 0) ? bus.route : builtRoute));

  // Debug: log what route we intend to render
  console.log('Rendering routeToUse:', routeToUse, { ghRoute, preciseRoute, builtRoute });

  // AnimatedBus component: moves a Marker along the provided route coordinates
  const AnimatedBus: React.FC<{ route: Array<[number, number]> }> = ({ route }) => {
    const [index, setIndex] = useState(0);
    // create a custom bus icon (public free PNG)
    const busIcon = L.icon({
      iconUrl: 'https://cdn-icons-png.flaticon.com/512/61/61207.png',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    useEffect(() => {
      if (!route || route.length === 0) return;
      setIndex(0);
      const id = setInterval(() => {
        setIndex(prev => {
          const next = prev + 1;
          if (next >= route.length) return 0; // loop
          return next;
        });
      }, 500);
      return () => clearInterval(id);
    }, [route]);

    const pos = (route && route.length > 0) ? (route[index] as [number, number]) : null;
    if (!pos) return null;
    return (
      <Marker position={pos} icon={busIcon} />
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center">
            <button
              onClick={onBack}
              className="mr-4 p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Bus {bus.number}</h1>
              <p className="text-gray-600">{bus.startLocation.name} → {bus.endLocation.name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Bus Information */}
          <div className="lg:col-span-1 space-y-6">
            {/* Status Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Current Status</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(bus.currentStatus)}`}>
                    {bus.currentStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">ETA:</span>
                  <span className="font-medium text-gray-900">{bus.eta}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Driver:</span>
                  <span className="font-medium text-gray-900">{bus.driverName}</span>
                </div>
              </div>
            </div>

            {/* Route Information */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Route Details</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-green-600 mt-1" />
                  <div>
                    <p className="text-sm text-gray-600">Departure</p>
                    <p className="font-medium text-gray-900">{bus.startLocation.name}</p>
                    <p className="text-sm text-gray-500">{bus.startTime}</p>
                  </div>
                </div>

                <div className="border-l-2 border-gray-200 ml-2 pl-6 py-2">
                  {bus.stops.slice(1, -1).map((stop, _index) => (
                    <div key={stop.id} className="flex items-start space-x-3 mb-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                      <div>
                        <p className="font-medium text-gray-900">{stop.name}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-red-600 mt-1" />
                  <div>
                    <p className="text-sm text-gray-600">Destination</p>
                    <p className="font-medium text-gray-900">{bus.endLocation.name}</p>
                    <p className="text-sm text-gray-500">{bus.endTime}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Updates */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Live Updates</h3>
              <div className="space-y-3">
                {bus.currentStatus === 'On the Way' && (
                  <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                    <Navigation2 className="h-5 w-5 text-blue-600 mt-1" />
                    <div>
                      <p className="text-sm text-blue-800 font-medium">Bus is moving</p>
                      <p className="text-xs text-blue-600">
                        Last updated: {currentTime.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                )}
                
                {bus.currentStatus === 'Yet to Start' && (
                  <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                    <Clock className="h-5 w-5 text-yellow-600 mt-1" />
                    <div>
                      <p className="text-sm text-yellow-800 font-medium">Waiting to depart</p>
                      <p className="text-xs text-yellow-600">
                        Scheduled start: {bus.startTime}
                      </p>
                    </div>
                  </div>
                )}

                {bus.currentStatus === 'Reached' && (
                  <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                    <MapPin className="h-5 w-5 text-green-600 mt-1" />
                    <div>
                      <p className="text-sm text-green-800 font-medium">Reached destination</p>
                      <p className="text-xs text-green-600">
                        Arrived at {bus.endLocation.name}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Live Map</h3>
              <Map
                center={(ghRoute && ghRoute.length > 0) ? ghRoute[0] as any : (bus.currentLocation || bus.startLocation.coordinates) as any}
                zoom={6}
                markers={getMapMarkers()}
                route={routeToUse}
                className="h-96 lg:h-[600px] rounded-lg overflow-hidden"
                          >
                          {routeToUse && routeToUse.length > 0 && (
                            <>
                              <AnimatedBus route={routeToUse as Array<[number, number]>} />
                            </>
                          )}
              </Map>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusTracking;