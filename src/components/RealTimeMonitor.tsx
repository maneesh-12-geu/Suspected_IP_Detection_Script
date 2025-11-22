import { useState, useEffect, useRef } from 'react';
import { Activity, Pause, Play, Zap } from 'lucide-react';
import type { LogAnalysis } from '../App';

interface RealTimeMonitorProps {
  data: LogAnalysis;
  onAlert: (type: 'error' | 'warning' | 'info', message: string) => void;
}

interface ActivityEvent {
  id: string;
  ip: string;
  timestamp: Date;
  type: 'login_attempt' | 'error' | 'burst' | 'suspected';
  message: string;
}

export function RealTimeMonitor({ data, onAlert }: RealTimeMonitorProps) {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [speed, setSpeed] = useState(1);
  const eventLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMonitoring) return;

    // Simulate real-time events based on the actual log data
    const interval = setInterval(() => {
      // Pick a random IP from the data
      const ips = Object.keys(data.ipCount);
      if (ips.length === 0) return;

      const randomIP = ips[Math.floor(Math.random() * ips.length)];
      const isSuspected = data.suspectedIPs[randomIP];
      const ipErrors = data.ipErrorCount[randomIP] || 0;
      const ipTotal = data.ipCount[randomIP] || 0;
      const errorRate = ipTotal > 0 ? ipErrors / ipTotal : 0;

      let eventType: ActivityEvent['type'] = 'login_attempt';
      let message = `Login attempt from ${randomIP}`;
      let alertType: 'error' | 'warning' | 'info' | null = null;

      // Determine event type based on IP characteristics
      if (isSuspected) {
        const rand = Math.random();
        if (rand < 0.4) {
          eventType = 'suspected';
          message = `Suspicious activity from ${randomIP}: ${isSuspected.reasons[0]}`;
          alertType = 'error';
        } else if (rand < 0.7) {
          eventType = 'burst';
          message = `High-frequency requests from ${randomIP}`;
          alertType = 'warning';
        } else {
          eventType = 'error';
          message = `Failed login from ${randomIP} (${Math.floor(errorRate * 100)}% error rate)`;
        }
      } else if (errorRate > 0.5) {
        eventType = 'error';
        message = `Failed login from ${randomIP}`;
      }

      const newEvent: ActivityEvent = {
        id: `${Date.now()}-${Math.random()}`,
        ip: randomIP,
        timestamp: new Date(),
        type: eventType,
        message,
      };

      setEvents(prev => [newEvent, ...prev].slice(0, 100));

      if (alertType) {
        onAlert(alertType, message);
      }
    }, 2000 / speed);

    return () => clearInterval(interval);
  }, [isMonitoring, speed, data, onAlert]);

  useEffect(() => {
    // Auto-scroll to top when new events arrive
    if (eventLogRef.current) {
      eventLogRef.current.scrollTop = 0;
    }
  }, [events]);

  const getEventColor = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'suspected':
        return 'border-red-500 bg-red-50';
      case 'error':
        return 'border-orange-500 bg-orange-50';
      case 'burst':
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-slate-300 bg-white';
    }
  };

  const getEventIcon = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'suspected':
        return '🚨';
      case 'error':
        return '⚠️';
      case 'burst':
        return '⚡';
      default:
        return '🔵';
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-slate-900">Real-Time Activity Monitor</h2>
              <p className="text-slate-600">
                Simulated live monitoring of login attempts based on your log data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Speed Control */}
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-slate-600" />
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
                <option value={5}>5x</option>
              </select>
            </div>

            {/* Play/Pause */}
            <button
              onClick={() => setIsMonitoring(!isMonitoring)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                isMonitoring
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {isMonitoring ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Resume
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-md p-4">
          <p className="text-slate-600">Active IPs</p>
          <p className="text-slate-900">{Object.keys(data.ipCount).length}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <p className="text-slate-600">Suspected IPs</p>
          <p className="text-red-600">{Object.keys(data.suspectedIPs).length}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <p className="text-slate-600">Total Events</p>
          <p className="text-slate-900">{events.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <p className="text-slate-600">Monitoring</p>
          <p className={isMonitoring ? 'text-green-600' : 'text-orange-600'}>
            {isMonitoring ? 'Active' : 'Paused'}
          </p>
        </div>
      </div>

      {/* Event Log */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-slate-900">Activity Feed</h3>
        </div>
        <div
          ref={eventLogRef}
          className="h-[600px] overflow-y-auto p-4 space-y-2"
        >
          {events.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-500">
              {isMonitoring ? 'Waiting for events...' : 'Monitoring paused'}
            </div>
          ) : (
            events.map((event) => (
              <div
                key={event.id}
                className={`border-l-4 p-4 rounded-r-lg transition-all ${getEventColor(event.type)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <span className="text-2xl">{getEventIcon(event.type)}</span>
                    <div className="flex-1">
                      <p className="text-slate-900">{event.message}</p>
                      <div className="flex items-center gap-4 mt-2 text-slate-600">
                        <span className="font-mono">{event.ip}</span>
                        <span>•</span>
                        <span>{event.timestamp.toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>
                  {event.type === 'suspected' && (
                    <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-sm">
                      THREAT
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* IP Activity Heatmap */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-slate-900 mb-4">Top Active IPs (Last 100 Events)</h3>
        <div className="space-y-2">
          {Object.entries(
            events.slice(0, 100).reduce((acc, event) => {
              acc[event.ip] = (acc[event.ip] || 0) + 1;
              return acc;
            }, {} as Record<string, number>)
          )
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
            .map(([ip, count]) => {
              const isSuspected = data.suspectedIPs[ip];
              const maxCount = Math.max(
                ...Object.values(
                  events.slice(0, 100).reduce((acc, event) => {
                    acc[event.ip] = (acc[event.ip] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>)
                )
              );
              const width = (count / maxCount) * 100;

              return (
                <div key={ip} className="flex items-center gap-3">
                  <span className="font-mono text-slate-700 w-36">{ip}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        isSuspected ? 'bg-red-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className="text-slate-600 w-12 text-right">{count}</span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
