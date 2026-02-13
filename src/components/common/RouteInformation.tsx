import React from 'react';
import { MapPin, Navigation } from 'lucide-react';

type Point = { name: string; time: string };

interface RouteInformationProps {
  departure: Point;
  destination: Point;
  stops: string[];
}

const RouteInformation: React.FC<RouteInformationProps> = ({ departure, destination, stops }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 max-w-md">
      <div className="flex items-start gap-4">
        {/* Left column: icons + connecting line */}
        <div className="relative flex flex-col items-center">
          {/* Top icon (start) */}
          <div className="z-10">
            <div className="bg-green-100 text-green-700 p-2 rounded-full border border-green-200">
              <MapPin className="w-4 h-4" />
            </div>
          </div>

          {/* vertical line spanning stops area */}
          <div className="absolute top-10 bottom-10 w-px bg-gray-200" />

          {/* stops icons */}
          <div className="flex flex-col items-center space-y-6 mt-2">
            {stops.map((s, i) => (
              <div key={i} title={s} className="flex items-center justify-center w-6 h-6 bg-gray-100 rounded-full border border-gray-200">
                <Navigation className="w-3 h-3 text-gray-600" />
              </div>
            ))}
          </div>

          {/* Bottom icon (end) */}
          <div className="z-10 mt-2">
            <div className="bg-indigo-100 text-indigo-700 p-2 rounded-full border border-indigo-200">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Right column: labels and names/times */}
        <div className="flex-1">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">From</div>
                <div className="text-sm font-semibold text-gray-900">{departure.name}</div>
              </div>
              <div className="text-sm text-gray-600">{departure.time}</div>
            </div>
          </div>

          <div className="mb-4">
            <ul className="pl-2">
              {stops.length === 0 ? (
                <li className="text-sm text-gray-500">No stops</li>
              ) : (
                stops.map((s, i) => (
                  <li key={i} className="text-sm text-gray-700 py-1">{s}</li>
                ))
              )}
            </ul>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">To</div>
                <div className="text-sm font-semibold text-gray-900">{destination.name}</div>
              </div>
              <div className="text-sm text-gray-600">{destination.time}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteInformation;
