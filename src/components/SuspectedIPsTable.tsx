import { useState, useMemo } from 'react';
import { Search, Download, AlertTriangle, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface SuspectedIPsTableProps {
  suspectedIPs: Record<string, {
    totalAttempts: number;
    errors: number;
    reasons: string[];
  }>;
}

type SortField = 'ip' | 'attempts' | 'errors' | 'errorRate';
type SortDirection = 'asc' | 'desc';

export function SuspectedIPsTable({ suspectedIPs }: SuspectedIPsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('attempts');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Convert to array for easier manipulation
  const suspectedArray = useMemo(() => {
    return Object.entries(suspectedIPs).map(([ip, data]) => ({
      ip,
      attempts: data.totalAttempts,
      errors: data.errors,
      errorRate: data.totalAttempts > 0 ? data.errors / data.totalAttempts : 0,
      reasons: data.reasons,
    }));
  }, [suspectedIPs]);

  // Filter and sort
  const filteredAndSorted = useMemo(() => {
    let result = suspectedArray.filter(item =>
      item.ip.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.reasons.some(r => r.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'ip':
          comparison = a.ip.localeCompare(b.ip);
          break;
        case 'attempts':
          comparison = a.attempts - b.attempts;
          break;
        case 'errors':
          comparison = a.errors - b.errors;
          break;
        case 'errorRate':
          comparison = a.errorRate - b.errorRate;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [suspectedArray, searchTerm, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 text-slate-400" />;
    }
    return sortDirection === 'asc' ? 
      <ArrowUp className="w-4 h-4 text-blue-600" /> : 
      <ArrowDown className="w-4 h-4 text-blue-600" />;
  };

  const exportToCSV = () => {
    const headers = ['IP Address', 'Total Attempts', 'Errors', 'Error Rate', 'Reasons'];
    const rows = filteredAndSorted.map(item => [
      item.ip,
      item.attempts,
      item.errors,
      `${(item.errorRate * 100).toFixed(1)}%`,
      item.reasons.join('; '),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suspected_ips_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (suspectedArray.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <Shield className="w-16 h-16 text-green-600 mx-auto mb-4" />
        <h3 className="text-slate-900 mb-2">No Suspected IPs Found</h3>
        <p className="text-slate-600">
          No suspicious activity detected with current thresholds. Your logs appear to be clean!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-slate-900 mb-1">Suspected IP Addresses</h2>
            <p className="text-slate-600">
              {filteredAndSorted.length} suspected IP{filteredAndSorted.length !== 1 ? 's' : ''} detected
            </p>
          </div>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by IP address or reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left py-3 px-4">
                  <button
                    onClick={() => handleSort('ip')}
                    className="flex items-center gap-2 text-slate-700 hover:text-slate-900"
                  >
                    IP Address
                    {getSortIcon('ip')}
                  </button>
                </th>
                <th className="text-right py-3 px-4">
                  <button
                    onClick={() => handleSort('attempts')}
                    className="flex items-center gap-2 ml-auto text-slate-700 hover:text-slate-900"
                  >
                    Attempts
                    {getSortIcon('attempts')}
                  </button>
                </th>
                <th className="text-right py-3 px-4">
                  <button
                    onClick={() => handleSort('errors')}
                    className="flex items-center gap-2 ml-auto text-slate-700 hover:text-slate-900"
                  >
                    Errors
                    {getSortIcon('errors')}
                  </button>
                </th>
                <th className="text-right py-3 px-4">
                  <button
                    onClick={() => handleSort('errorRate')}
                    className="flex items-center gap-2 ml-auto text-slate-700 hover:text-slate-900"
                  >
                    Error Rate
                    {getSortIcon('errorRate')}
                  </button>
                </th>
                <th className="text-left py-3 px-4 text-slate-700">Reasons</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((item) => (
                <tr key={item.ip} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                      <span className="font-mono text-slate-900">{item.ip}</span>
                    </div>
                  </td>
                  <td className="text-right py-4 px-4 text-slate-700">
                    {item.attempts.toLocaleString()}
                  </td>
                  <td className="text-right py-4 px-4 text-red-600">
                    {item.errors.toLocaleString()}
                  </td>
                  <td className="text-right py-4 px-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full ${
                      item.errorRate >= 0.75 ? 'bg-red-100 text-red-700' :
                      item.errorRate >= 0.5 ? 'bg-orange-100 text-orange-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {(item.errorRate * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="space-y-1">
                      {item.reasons.map((reason, idx) => (
                        <div
                          key={idx}
                          className="inline-block mr-2 mb-1 px-2 py-1 bg-red-50 text-red-700 rounded text-sm"
                        >
                          {reason}
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredAndSorted.length === 0 && (
          <div className="p-12 text-center text-slate-500">
            No results found for "{searchTerm}"
          </div>
        )}
      </div>
    </div>
  );
}

function Shield({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  );
}
