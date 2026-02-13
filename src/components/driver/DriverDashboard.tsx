import React, { useState, useEffect } from 'react';
import { MapPin, Clock, Users, Navigation, LogOut } from 'lucide-react';
import { Driver, Bus, BusRoute, DriverOverride } from '../../types';
import { generateMockBuses, getStatusColor, mockLocations } from '../../utils/mockData';
import Map from '../common/Map';

interface DriverDashboardProps {
  driver: Driver;
  route?: BusRoute;
  onLogout: () => void;
  onBack?: () => void;
  driver2Override?: DriverOverride | null;
  onSaveDriver2?: (override: DriverOverride) => void;
  onViewGuest?: () => void;
  onStartGeo?: () => void;
}

const DriverDashboard: React.FC<DriverDashboardProps> = ({ driver, route, onLogout, onBack, driver2Override, onSaveDriver2, onViewGuest, onStartGeo }) => {
  const [currentBus, setCurrentBus] = useState<Bus | null>(null);

  // If the logged-in driver is driver2, show override form instead of default data
  const isDriver2 = driver.username === 'driver2';

  const [form, setForm] = useState<DriverOverride>(() => ({
    driverName: driver2Override?.driverName || driver.name,
    busNumber: driver2Override?.busNumber || '',
    fromLocationId: driver2Override?.fromLocationId || mockLocations[0].id,
    toLocationId: driver2Override?.toLocationId || mockLocations[1].id,
    stopsLocationIds: driver2Override?.stopsLocationIds || [],
    gpsEnabled: driver2Override?.gpsEnabled ?? false,
  }));

  useEffect(() => {
    if (driver2Override) setForm(driver2Override);
  }, [driver2Override]);

  const addStop = () => setForm(s => ({ ...s, stopsLocationIds: [...s.stopsLocationIds, mockLocations[0].id] }));
  const updateStop = (index: number, value: string) => setForm(s => ({ ...s, stopsLocationIds: s.stopsLocationIds.map((st, i) => i === index ? value : st) }));
  const removeStop = (index: number) => setForm(s => ({ ...s, stopsLocationIds: s.stopsLocationIds.filter((_, i) => i !== index) }));

  const [saved, setSaved] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);

  const handleSave = () => {
    if (onSaveDriver2) onSaveDriver2(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  useEffect(() => {
    // Find the bus for this driver
    const buses = generateMockBuses();
    const driverBus = buses.find(bus => bus.driverId === driver.id);
    setCurrentBus(driverBus || null);

    return () => {};
  }, [driver.id]);

  const updateBusStatus = (newStatus: Bus['currentStatus']) => {
    if (currentBus) {
      setCurrentBus({ ...currentBus, currentStatus: newStatus });
    }
  };

  // If driver2, always render the override form (remove default data view)
  if (isDriver2) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl p-6">
          <h2 className="text-xl font-bold mb-4">Driver2 - Enter Bus Details</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Driver Name</label>
              <input className="w-full border rounded-lg p-2" value={form.driverName} onChange={e => setForm(f => ({ ...f, driverName: e.target.value }))} />
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-1">Bus Number</label>
              <input className="w-full border rounded-lg p-2" value={form.busNumber} onChange={e => setForm(f => ({ ...f, busNumber: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">From Location</label>
                <select className="w-full border rounded-lg p-2" value={form.fromLocationId} onChange={e => setForm(f => ({ ...f, fromLocationId: e.target.value }))}>
                  {mockLocations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">To Location</label>
                <select className="w-full border rounded-lg p-2" value={form.toLocationId} onChange={e => setForm(f => ({ ...f, toLocationId: e.target.value }))}>
                  {mockLocations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-2">Stops Between</label>
              <div className="space-y-2">
                {form.stopsLocationIds.map((stopId, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select className="flex-1 border rounded-lg p-2" value={stopId} onChange={e => updateStop(idx, e.target.value)}>
                      {mockLocations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                    </select>
                    <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={() => removeStop(idx)}>Remove</button>
                  </div>
                ))}
                <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded" onClick={addStop}>Add Stop</button>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <label className="text-sm text-gray-700">GPS</label>
              {!form.gpsEnabled ? (
                <button
                  className="px-3 py-1 bg-blue-600 text-white rounded"
                  onClick={() => {
                    // enable locally and persist immediately so user action causes permission prompt only
                    setForm(f => ({ ...f, gpsEnabled: true }));
                    if (onSaveDriver2) onSaveDriver2({ ...form, gpsEnabled: true });
                    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
                      try {
                        navigator.geolocation.getCurrentPosition((_pos) => {
                          setGpsMessage('Location access granted');
                          setTimeout(() => setGpsMessage(null), 2500);
                          if (onStartGeo) onStartGeo();
                        }, (_err) => {
                          setGpsMessage('Location access denied or unavailable');
                          setTimeout(() => setGpsMessage(null), 2500);
                        }, { enableHighAccuracy: true, timeout: 10000 });
                      } catch (e) {
                        setGpsMessage('Unable to request location');
                        setTimeout(() => setGpsMessage(null), 2500);
                      }
                    } else {
                      setGpsMessage('Geolocation not supported');
                      setTimeout(() => setGpsMessage(null), 2500);
                    }
                  }}
                >
                  Enable Location
                </button>
              ) : (
                <div className="text-sm text-green-600">Enabled</div>
              )}
              {gpsMessage && <div className="text-sm text-gray-600">{gpsMessage}</div>}
            </div>

            <div className="flex justify-between items-center">
              <div>{saved && <span className="text-sm text-green-600">Saved ✓</span>}</div>
              <div className="flex items-center gap-3">
                <button className="px-4 py-2 bg-gray-200 text-gray-700 rounded" onClick={() => (typeof onViewGuest === 'function' ? onViewGuest() : (onBack && onBack()))}>View as Guest</button>
                <button className="px-4 py-2 bg-green-600 text-white rounded" onClick={handleSave}>Save</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayBus = currentBus || (route ? {
    id: 'temp',
    number: 'SC000',
    driverId: driver.id,
    driverName: driver.name,
    startLocation: route.startLocation,
    endLocation: route.endLocation,
    startTime: route.startTime,
    endTime: route.endTime,
    currentStatus: 'Yet to Start' as const,
    currentLocation: route.startLocation.coordinates,
    route: route.route,
    stops: route.stops,
    eta: route.endTime
  } : {
    id: 'temp',
    number: 'SC000',
    driverId: driver.id,
    driverName: driver.name,
    startLocation: { id: '', name: 'Unknown', coordinates: [0,0] },
    endLocation: { id: '', name: 'Unknown', coordinates: [0,0] },
    startTime: '',
    endTime: '',
    currentStatus: 'Yet to Start' as const,
    currentLocation: [0,0] as [number, number],
    route: [] as [number, number][],
    stops: [] as any,
    eta: ''
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2 rounded-md hover:bg-gray-100 transition-colors duration-150"
                >
                  <svg className="h-5 w-5 text-gray-700" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Driver Dashboard</h1>
                <p className="text-gray-600">Welcome back, {driver.name}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center space-x-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            >
              <LogOut className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 p-3 rounded-full mr-4">
                <Navigation className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Bus Number</p>
                <p className="text-xl font-bold text-gray-900">{displayBus.number}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-full mr-4">
                <MapPin className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Current Status</p>
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(displayBus.currentStatus)}`}>
                  {displayBus.currentStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-yellow-100 p-3 rounded-full mr-4">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">ETA</p>
                <p className="text-xl font-bold text-gray-900">{displayBus.eta}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Route Information and Map */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Route Information</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b">
                <span className="text-gray-600">From:</span>
                <span className="font-medium">{displayBus.startLocation.name}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b">
                <span className="text-gray-600">To:</span>
                <span className="font-medium">{displayBus.endLocation.name}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b">
                <span className="text-gray-600">Start Time:</span>
                <span className="font-medium">{displayBus.startTime}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b">
                <span className="text-gray-600">End Time:</span>
                <span className="font-medium">{displayBus.endTime}</span>
              </div>
            </div>

            {/* Status Control */}
            <div className="mt-6">
              <h4 className="text-md font-medium text-gray-900 mb-3">Update Status</h4>
              <div className="flex flex-wrap gap-2">
                {['Yet to Start', 'On the Way', 'Reached'].map((status) => (
                  <button
                    key={status}
                    onClick={() => updateBusStatus(status as Bus['currentStatus'])}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                      displayBus.currentStatus === status
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Route Map</h3>
            <Map
              center={displayBus.currentLocation}
              zoom={6}
              markers={[
                {
                  position: displayBus.startLocation.coordinates,
                  popup: `Start: ${displayBus.startLocation.name}`,
                  color: '#10B981'
                },
                {
                  position: displayBus.currentLocation,
                  popup: `Current Location`,
                  color: '#3B82F6'
                },
                {
                  position: displayBus.endLocation.coordinates,
                  popup: `End: ${displayBus.endLocation.name}`,
                  color: '#EF4444'
                }
              ]}
              route={displayBus.route}
              className="h-80 rounded-lg overflow-hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;