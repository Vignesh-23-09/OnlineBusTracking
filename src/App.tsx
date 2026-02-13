import React, { useState, useEffect, useRef } from 'react';
import Navigation from './components/common/Navigation';
import Login from './components/common/Login';
import DriverLogin from './components/driver/DriverLogin';
import RouteForm from './components/driver/RouteForm';
import DriverDashboard from './components/driver/DriverDashboard';
import AdminDashboard from './components/admin/AdminDashboard';
import GuestLanding from './components/guest/GuestLanding';
import BusList from './components/guest/BusList';
import BusTracking from './components/guest/BusTracking';
import { Driver, Bus, BusRoute, DriverOverride } from './types';
import { mockLocations, simulateBusMovement } from './utils/mockData';

type AppView = 
  | 'login'
  | 'guest' 
  | 'bus-list' 
  | 'bus-tracking' 
  | 'driver-login' 
  | 'driver-route-form' 
  | 'driver-dashboard'
  | 'admin-dashboard';

function App() {
  const [currentView, setCurrentView] = useState<AppView>('login');
  const [currentDriver, setCurrentDriver] = useState<Driver | null>(null);
  const [currentRoute, setCurrentRoute] = useState<BusRoute | null>(null);
  const [selectedBus, setSelectedBus] = useState<Bus | null>(null);
  const [searchParams, setSearchParams] = useState<{ from: string; to: string } | null>(null);
  const [driver2Override, setDriver2Override] = useState<DriverOverride | null>(null);
  const [driver2Bus, setDriver2Bus] = useState<Bus | null>(null);
  const simRef = useRef<any>(null);
  const geoWatchRef = useRef<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const initialLoadRef = React.useRef(true);
  const [startGeo, setStartGeo] = useState(false);

  const handleDriverLogin = (driver: Driver) => {
    setCurrentDriver(driver);
    // Check if driver has existing route
    setCurrentView('driver-dashboard');
  };

  const saveDriver2Override = (override: import('./types').DriverOverride) => {
    setDriver2Override(override);
    try {
      localStorage.setItem('driver2Override', JSON.stringify(override));
    } catch (e) {}
    // do not auto-navigate — the override will be shown when a guest searches the matching route
    // driver can still click 'View as Guest' to jump there explicitly
    // show toast
    setToastMessage('Saved and shown to guests');
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load persisted override on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('driver2Override');
      if (raw) setDriver2Override(JSON.parse(raw));
    } catch (e) {}
  }, []);

  // Start/stop simulation when driver2Override changes — only when user requested geolocation start
  useEffect(() => {
    // On initial load (when we hydrate from localStorage) do not auto-start GPS or simulation
    if (initialLoadRef.current) {
      initialLoadRef.current = false;
      return;
    }

    // if user hasn't clicked to start geolocation, don't start watching
    if (!startGeo) {
      // but if there is an existing sim/watch, clear it
      if (simRef.current) {
        clearInterval(simRef.current);
        simRef.current = null;
      }
      if (geoWatchRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        try {
          navigator.geolocation.clearWatch(geoWatchRef.current);
        } catch (e) {}
        geoWatchRef.current = null;
      }
      return;
    }

    // clear any existing sim
    if (simRef.current) {
      clearInterval(simRef.current);
      simRef.current = null;
    }
    if (geoWatchRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      try {
        navigator.geolocation.clearWatch(geoWatchRef.current);
      } catch (e) {}
      geoWatchRef.current = null;
    }

    if (!driver2Override) {
      setDriver2Bus(null);
      return;
    }

    if (driver2Override.gpsEnabled) {
      const from = mockLocations.find(l => l.id === driver2Override.fromLocationId);
      const to = mockLocations.find(l => l.id === driver2Override.toLocationId);
      const stops = driver2Override.stopsLocationIds.map(id => mockLocations.find(l => l.id === id)!).filter(Boolean);
      if (!from || !to) {
        setDriver2Bus(null);
        return;
      }

      const routeCoords: [number, number][] = [from.coordinates, ...stops.map(s => s.coordinates), to.coordinates];
      const bus: Bus = {
        id: 'override-2',
        number: driver2Override.busNumber || 'Custom',
        driverId: '2',
        driverName: driver2Override.driverName || 'Driver2',
        startLocation: from,
        endLocation: to,
        startTime: 'N/A',
        endTime: 'N/A',
        currentStatus: 'On the Way',
        currentLocation: routeCoords[0] as [number, number],
        route: routeCoords as [number, number][],
        stops: stops as any,
        eta: 'N/A'
      };

      // If device geolocation available, prefer live device coords
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        setDriver2Bus(bus);
        try {
          const watchId = navigator.geolocation.watchPosition((pos) => {
            const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
            setDriver2Bus(prev => prev ? { ...prev, currentLocation: coords, currentStatus: 'On the Way' } : { ...bus, currentLocation: coords, currentStatus: 'On the Way' });
          }, (_err) => {
            // permission denied or error -> fallback to simulated movement
            const interval = simulateBusMovement(bus, (updatedBus) => {
              setDriver2Bus(updatedBus);
            });
            if (interval) simRef.current = interval;
          }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 });
          geoWatchRef.current = watchId as unknown as number;
        } catch (e) {
          const interval = simulateBusMovement(bus, (updatedBus) => {
            setDriver2Bus(updatedBus);
          });
          if (interval) simRef.current = interval;
        }
      } else {
        setDriver2Bus(bus);
        const interval = simulateBusMovement(bus, (updatedBus) => {
          setDriver2Bus(updatedBus);
        });
        if (interval) simRef.current = interval;
      }
    } else {
      // not enabled
      setDriver2Bus(null);
    }
  }, [driver2Override]);

  const handleRoleSelect = (role: 'guest' | 'driver' | 'admin') => {
    if (role === 'guest') {
      setCurrentView('guest');
    } else if (role === 'driver') {
      setCurrentView('driver-login');
    } else if (role === 'admin') {
      setCurrentView('admin-dashboard');
    }
  };

  const handleDriverLogout = () => {
    setCurrentDriver(null);
    setCurrentRoute(null);
    setCurrentView('guest');
  };

  const handleRouteSubmit = (route: BusRoute) => {
    setCurrentRoute(route);
    setCurrentView('driver-dashboard');
  };

  const handleGuestSearch = (fromId: string, toId: string) => {
    setSearchParams({ from: fromId, to: toId });
    setCurrentView('bus-list');
  };

  const handleSelectBus = (bus: Bus) => {
    setSelectedBus(bus);
    setCurrentView('bus-tracking');
  };

  const handleBack = () => {
    if (currentView === 'bus-list') {
      setCurrentView('guest');
      setSearchParams(null);
    } else if (currentView === 'bus-tracking') {
      setCurrentView('bus-list');
      setSelectedBus(null);
    }
  };

  const renderCurrentView = () => {
    if (currentView === 'login') {
      return <Login onSelectRole={handleRoleSelect} />;
    }
    switch (currentView) {
      case 'driver-login':
        return <DriverLogin onLogin={handleDriverLogin} onBack={() => setCurrentView('login')} />;
      
      case 'driver-route-form':
        return <RouteForm onSubmit={handleRouteSubmit} />;
      
      case 'driver-dashboard':
        return currentDriver ? (
          <DriverDashboard 
            driver={currentDriver} 
            route={currentRoute || undefined}
            onLogout={handleDriverLogout}
            onBack={() => setCurrentView('login')}
            driver2Override={driver2Override}
            onSaveDriver2={saveDriver2Override}
            onViewGuest={() => {
              if (driver2Override) {
                setSearchParams({ from: driver2Override.fromLocationId, to: driver2Override.toLocationId });
                setCurrentView('bus-list');
              } else {
                setCurrentView('guest');
              }
            }}
            onStartGeo={() => setStartGeo(true)}
          />
        ) : null;
      case 'admin-dashboard':
        return <AdminDashboard onLogout={() => setCurrentView('login')} />;
      
      case 'bus-list':
        return searchParams ? (
          <BusList
            fromCityId={searchParams.from}
            toCityId={searchParams.to}
            onBack={handleBack}
            onSelectBus={handleSelectBus}
            driver2Override={driver2Override}
            driver2Bus={driver2Bus}
          />
        ) : null;
      
      case 'bus-tracking':
        return selectedBus ? (
          <BusTracking
            bus={selectedBus}
            onBack={handleBack}
          />
        ) : null;
      
      default:
        return <GuestLanding onSearch={handleGuestSearch} onBack={() => setCurrentView('login')} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation 
      currentView={currentView} 
      onViewChange={(view: AppView) => setCurrentView(view)} 
      />
      {renderCurrentView()}
      {toastMessage && (
        <div className="fixed right-4 bottom-6 bg-black text-white px-4 py-2 rounded shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;