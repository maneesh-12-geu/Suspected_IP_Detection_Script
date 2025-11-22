import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, Shield, AlertTriangle, Clock } from 'lucide-react';
import type { LogAnalysis } from '../App';

interface AnalysisDashboardProps {
  data: LogAnalysis;
}

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

export function AnalysisDashboard({ data }: AnalysisDashboardProps) {
  // Prepare hourly data for chart
  const hourlyData = Object.entries(data.hourCount)
    .filter(([hour]) => hour !== '??')
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([hour, count]) => ({
      hour: `${hour}:00`,
      attempts: count,
    }));

  // Prepare top IPs data
  const topIPsData = data.topIPs.slice(0, 10).map(item => ({
    ip: item.ip,
    attempts: item.attempts,
    errors: item.errors,
  }));

  // Error distribution
  const errorDistribution = [
    {
      name: 'Successful',
      value: Object.values(data.ipCount).reduce((sum, count) => sum + count, 0) - 
             Object.values(data.ipErrorCount).reduce((sum, count) => sum + count, 0),
    },
    {
      name: 'Errors (4xx/5xx)',
      value: Object.values(data.ipErrorCount).reduce((sum, count) => sum + count, 0),
    },
  ];

  const totalAttempts = Object.values(data.ipCount).reduce((sum, count) => sum + count, 0);
  const totalErrors = Object.values(data.ipErrorCount).reduce((sum, count) => sum + count, 0);
  const uniqueIPs = Object.keys(data.ipCount).length;
  const suspectedCount = Object.keys(data.suspectedIPs).length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 mb-1">Total Attempts</p>
              <p className="text-slate-900">{totalAttempts.toLocaleString()}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 mb-1">Unique IPs</p>
              <p className="text-slate-900">{uniqueIPs.toLocaleString()}</p>
            </div>
            <Shield className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 mb-1">Error Responses</p>
              <p className="text-slate-900">{totalErrors.toLocaleString()}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 mb-1">Suspected IPs</p>
              <p className="text-slate-900">{suspectedCount.toLocaleString()}</p>
            </div>
            <Shield className="w-8 h-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* Peak Hours */}
      {data.peakHours.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-blue-600" />
            <h3 className="text-slate-900">Peak Activity Hours</h3>
          </div>
          <div className="space-y-2">
            {data.peakHours.map(peak => (
              <div key={peak.hour} className="p-4 bg-blue-50 rounded-lg">
                <p className="text-slate-900">
                  {peak.hour === '??' ? 'Unknown time' : `${peak.hour}:00`}
                  <span className="text-blue-600 ml-2">({peak.count} login attempts)</span>
                </p>
                <p className="text-slate-600">
                  {peak.ips.slice(0, 5).join(', ')}
                  {peak.ips.length > 5 && ` and ${peak.ips.length - 5} more IPs`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-slate-900 mb-4">Login Attempts by Hour</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="attempts" fill="#3b82f6" name="Attempts" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Error Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-slate-900 mb-4">Success vs Error Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={errorDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {errorDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#ef4444'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top IPs Chart */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-slate-900 mb-4">Top 10 IPs by Activity</h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={topIPsData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="ip" type="category" width={120} />
            <Tooltip />
            <Legend />
            <Bar dataKey="attempts" fill="#3b82f6" name="Total Attempts" />
            <Bar dataKey="errors" fill="#ef4444" name="Errors" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Stats Table */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-slate-900 mb-4">Top IPs - Detailed View</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-slate-700">IP Address</th>
                <th className="text-right py-3 px-4 text-slate-700">Total Attempts</th>
                <th className="text-right py-3 px-4 text-slate-700">Errors</th>
                <th className="text-right py-3 px-4 text-slate-700">Error Rate</th>
                <th className="text-center py-3 px-4 text-slate-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.topIPs.map((item, index) => (
                <tr key={item.ip} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-slate-900">{item.ip}</td>
                  <td className="text-right py-3 px-4 text-slate-700">{item.attempts.toLocaleString()}</td>
                  <td className="text-right py-3 px-4 text-slate-700">{item.errors.toLocaleString()}</td>
                  <td className="text-right py-3 px-4">
                    <span className={`${item.errorRate > 0.5 ? 'text-red-600' : item.errorRate > 0.25 ? 'text-orange-600' : 'text-green-600'}`}>
                      {(item.errorRate * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    {data.suspectedIPs[item.ip] ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full bg-red-100 text-red-700">
                        Suspected
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full bg-green-100 text-green-700">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
