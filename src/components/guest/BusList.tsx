import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Clock, Eye, Users } from 'lucide-react';
import { generateMockBuses, getStatusColor, simulateBusMovement, mockLocations } from '../../utils/mockData';
import { Bus } from '../../types';

interface BusListProps {
  fromCityId: string;
  toCityId: string;
  onBack: () => void;
  onSelectBus: (bus: Bus) => void;
  driver2Override?: import('../../types').DriverOverride | null;
  driver2Bus?: Bus | null;
}
const BusList: React.FC<BusListProps> = ({ fromCityId, toCityId, onBack, onSelectBus, driver2Override, driver2Bus }) => {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [filteredBuses, setFilteredBuses] = useState<Bus[]>([]);

  useEffect(() => {
    const allBuses = generateMockBuses();
    setBuses(allBuses);

    // Filter buses based on route
    const filtered = allBuses.filter(bus => 
      bus.startLocation.id === fromCityId && bus.endLocation.id === toCityId
    );
    setFilteredBuses(filtered);

    // Start simulation for moving buses
    const intervals: NodeJS.Timeout[] = [];
    
    filtered.forEach(bus => {
      if (bus.currentStatus === 'On the Way') {
        const interval = simulateBusMovement(bus, (updatedBus) => {
          setBuses(prevBuses => 
            prevBuses.map(b => b.id === updatedBus.id ? updatedBus : b)
          );
          setFilteredBuses(prevFiltered =>
            prevFiltered.map(b => b.id === updatedBus.id ? updatedBus : b)
          );
        });
        if (interval) intervals.push(interval);
      }
    });

    return () => {
      intervals.forEach(interval => clearInterval(interval));
    };
  }, [fromCityId, toCityId]);

  // Determine if driver2 override matches this searched route
  const hasOverrideForRoute = !!driver2Override && driver2Override.fromLocationId === fromCityId && driver2Override.toLocationId === toCityId;
  // Determine if live driver2Bus matches this searched route
  const driver2Match = !!driver2Bus && driver2Bus.startLocation.id === fromCityId && driver2Bus.endLocation.id === toCityId;

  // Resolve display names: prefer filtered buses, otherwise fall back to driver2Override locations only if it matches the route
  const fromCityName = filteredBuses[0]?.startLocation.name || (hasOverrideForRoute ? (mockLocations.find(l => l.id === driver2Override!.fromLocationId)?.name || 'Unknown') : 'Unknown');
  const toCityName = filteredBuses[0]?.endLocation.name || (hasOverrideForRoute ? (mockLocations.find(l => l.id === driver2Override!.toLocationId)?.name || 'Unknown') : 'Unknown');

  // If driver2 provided override matches route, create a synthetic bus entry for display
  const overrideEntry = (driver2Override && driver2Override.fromLocationId === fromCityId && driver2Override.toLocationId === toCityId)
    ? (() => {
        const fromLoc = mockLocations.find(l => l.id === driver2Override.fromLocationId);
        const toLoc = mockLocations.find(l => l.id === driver2Override.toLocationId);
        if (!fromLoc || !toLoc) return null;
        const stops = (driver2Override.stopsLocationIds || []).map(id => mockLocations.find(l => l.id === id)).filter(Boolean) as any[];
        const routeCoords: [number, number][] = [fromLoc.coordinates, ...stops.map(s => s.coordinates), toLoc.coordinates];
        return {
          id: 'override-2',
          number: driver2Override.busNumber || 'Custom',
          driverId: '2',
          driverName: driver2Override.driverName || 'Driver2',
          startLocation: fromLoc as any,
          endLocation: toLoc as any,
          startTime: 'N/A',
          endTime: 'N/A',
          currentStatus: driver2Override.gpsEnabled ? 'On the Way' : 'Yet to Start',
          currentLocation: routeCoords[0] as [number, number],
          route: routeCoords,
          stops: stops,
          eta: 'N/A'
        } as any;
      })()
    : null;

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
              <h1 className="text-2xl font-bold text-gray-900">Available Buses</h1>
              <p className="text-gray-600">{fromCityName} → {toCityName}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
  {filteredBuses.length === 0 && !hasOverrideForRoute ? (
          <div className="text-center py-16">
            <div className="bg-gray-100 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Users className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">No Buses Available</h3>
            <p className="text-gray-600 mb-6">
              No buses are currently running on this route. Please try a different route or check back later.
            </p>
            <button
              onClick={onBack}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Search Another Route
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-gray-600">
              Found {filteredBuses.length + ((driver2Match || overrideEntry) ? 1 : 0)} bus{(filteredBuses.length + ((driver2Match || overrideEntry) ? 1 : 0)) !== 1 ? 'es' : ''} on this route
            </p>
            
            {(driver2Match || overrideEntry) && (
              <div
                key={(driver2Match && driver2Bus!.id) || overrideEntry?.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1">
                          Bus {(driver2Bus && driver2Bus.number) || overrideEntry?.number}
                        </h3>
                        <p className="text-gray-600">Driver: {(driver2Bus && driver2Bus.driverName) || overrideEntry?.driverName}</p>
                      </div>
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor((driver2Bus && driver2Bus.currentStatus) || (overrideEntry && overrideEntry.currentStatus) as string)}`}>
                        {(driver2Bus && driver2Bus.currentStatus) || overrideEntry?.currentStatus}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-5 w-5 mr-2 text-green-600" />
                        <div>
                          <p className="text-sm">From</p>
                            <p className="font-medium text-gray-900">{(driver2Bus && driver2Bus.startLocation.name) || fromCityName}</p>
                        </div>
                      </div>

                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-5 w-5 mr-2 text-red-600" />
                        <div>
                          <p className="text-sm">To</p>
                            <p className="font-medium text-gray-900">{(driver2Bus && driver2Bus.endLocation.name) || toCityName}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-sm font-medium text-gray-700">Stops</p>
                      <ul className="list-disc list-inside text-gray-600">
                        {(driver2Bus ? (driver2Bus.stops || []) : (driver2Override?.stopsLocationIds || [])).map((sid: any, i: number) => {
                          if (driver2Bus) {
                            const stop = (driver2Bus.stops || [])[i];
                            return <li key={i}>{stop?.name || JSON.stringify(stop)}</li>;
                          }
                          const loc = (mockLocations as any).find((l: any) => l.id === sid);
                          return <li key={i}>{loc ? loc.name : sid}</li>;
                        })}
                      </ul>
                    </div>
                  </div>

                    <div className="lg:ml-6 mt-4 lg:mt-0 text-right">
                    <button
                      onClick={() => onSelectBus((driver2Match ? driver2Bus! : overrideEntry!) as Bus)}
                      className="w-full lg:w-auto bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center space-x-2"
                    >
                      <Eye className="h-5 w-5" />
                      <span>Track Bus</span>
                    </button>
                      <div className="mt-2 text-sm text-gray-600">GPS: {driver2Override?.gpsEnabled ? 'On' : 'Off'}</div>
                  </div>
                </div>
              </div>
            )}

            {filteredBuses.map((bus) => (
              <div
                key={bus.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1">
                          Bus {bus.number}
                        </h3>
                        <p className="text-gray-600">Driver: {bus.driverName}</p>
                      </div>
                      
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(bus.currentStatus)}`}>
                        {bus.currentStatus}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-5 w-5 mr-2 text-green-600" />
                        <div>
                          <p className="text-sm">From</p>
                          <p className="font-medium text-gray-900">{bus.startLocation.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-5 w-5 mr-2 text-red-600" />
                        <div>
                          <p className="text-sm">To</p>
                          <p className="font-medium text-gray-900">{bus.endLocation.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center text-gray-600">
                        <Clock className="h-5 w-5 mr-2" />
                        <div>
                          <p className="text-sm">Start Time</p>
                          <p className="font-medium text-gray-900">{bus.startTime}</p>
                        </div>
                      </div>

                      <div className="flex items-center text-gray-600">
                        <Clock className="h-5 w-5 mr-2" />
                        <div>
                          <p className="text-sm">ETA</p>
                          <p className="font-medium text-gray-900">{bus.eta}</p>
                        </div>
                      </div>
                    </div>

                    {bus.currentStatus === 'On the Way' && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <p className="text-blue-800 text-sm">
                          🚌 This bus is currently on the move! Track its live location.
                        </p>
                      </div>
                    )}

                    {bus.currentStatus === 'Yet to Start' && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                        <p className="text-yellow-800 text-sm">
                          ⏰ Bus will start at {bus.startTime}. Get ready!
                        </p>
                      </div>
                    )}

                    {bus.currentStatus === 'Reached' && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                        <p className="text-green-800 text-sm">
                          ✅ Bus has reached its destination.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="lg:ml-6 mt-4 lg:mt-0">
                    <button
                      onClick={() => onSelectBus(bus)}
                      className="w-full lg:w-auto bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center space-x-2"
                    >
                      <Eye className="h-5 w-5" />
                      <span>Track Bus</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BusList;