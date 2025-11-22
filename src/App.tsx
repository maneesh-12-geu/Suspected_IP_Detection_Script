import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { LogUpload } from './components/LogUpload';
import { AnalysisDashboard } from './components/AnalysisDashboard';
import { SuspectedIPsTable } from './components/SuspectedIPsTable';
import { RealTimeMonitor } from './components/RealTimeMonitor';
import { AlertPanel } from './components/AlertPanel';
import { Shield, BarChart3, FileUp, Activity } from 'lucide-react';

export interface LogAnalysis {
  hourCount: Record<string, number>;
  hourIPs: Record<string, string[]>;
  ipCount: Record<string, number>;
  ipErrorCount: Record<string, number>;
  ipStatuses: Record<string, number[]>;
  ipTimestamps: Record<string, Date[]>;
  suspectedIPs: Record<string, {
    totalAttempts: number;
    errors: number;
    reasons: string[];
  }>;
  peakHours: Array<{ hour: string; count: number; ips: string[] }>;
  topIPs: Array<{ ip: string; attempts: number; errors: number; errorRate: number }>;
}

export default function App() {
  const [analysisData, setAnalysisData] = useState<LogAnalysis | null>(null);
  const [alerts, setAlerts] = useState<Array<{
    id: string;
    type: 'error' | 'warning' | 'info';
    message: string;
    timestamp: Date;
  }>>([]);

  const handleAnalysisComplete = (data: LogAnalysis) => {
    setAnalysisData(data);
    
    // Generate alerts based on analysis
    const newAlerts = [];
    const suspectedCount = Object.keys(data.suspectedIPs).length;
    
    if (suspectedCount > 0) {
      newAlerts.push({
        id: Date.now().toString(),
        type: 'error' as const,
        message: `${suspectedCount} suspected IP(s) detected with malicious activity`,
        timestamp: new Date(),
      });
    }

    // Alert for high error rates
    const highErrorIPs = Object.entries(data.ipCount).filter(([ip, count]) => {
      const errors = data.ipErrorCount[ip] || 0;
      return count >= 20 && (errors / count) >= 0.25;
    });

    if (highErrorIPs.length > 0) {
      newAlerts.push({
        id: (Date.now() + 1).toString(),
        type: 'warning' as const,
        message: `${highErrorIPs.length} IP(s) with high error rates detected`,
        timestamp: new Date(),
      });
    }

    setAlerts(prev => [...newAlerts, ...prev].slice(0, 50));
  };

  const addAlert = (type: 'error' | 'warning' | 'info', message: string) => {
    setAlerts(prev => [{
      id: Date.now().toString(),
      type,
      message,
      timestamp: new Date(),
    }, ...prev].slice(0, 50));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-10 h-10 text-blue-600" />
            <h1 className="text-blue-600">Security Log Analyzer</h1>
          </div>
          <p className="text-slate-600">
            Upload and analyze web server logs to detect suspicious IPs, brute-force attempts, and security threats
          </p>
        </div>

        {/* Alert Panel */}
        <AlertPanel alerts={alerts} onDismiss={(id) => setAlerts(prev => prev.filter(a => a.id !== id))} />

        {/* Main Tabs */}
        <Tabs defaultValue="upload" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white shadow-sm">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <FileUp className="w-4 h-4" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="analysis" className="flex items-center gap-2" disabled={!analysisData}>
              <BarChart3 className="w-4 h-4" />
              Analysis
            </TabsTrigger>
            <TabsTrigger value="suspected" className="flex items-center gap-2" disabled={!analysisData}>
              <Shield className="w-4 h-4" />
              Suspected IPs
            </TabsTrigger>
            <TabsTrigger value="realtime" className="flex items-center gap-2" disabled={!analysisData}>
              <Activity className="w-4 h-4" />
              Real-Time Monitor
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload">
            <LogUpload onAnalysisComplete={handleAnalysisComplete} />
          </TabsContent>

          <TabsContent value="analysis">
            {analysisData && <AnalysisDashboard data={analysisData} />}
          </TabsContent>

          <TabsContent value="suspected">
            {analysisData && <SuspectedIPsTable suspectedIPs={analysisData.suspectedIPs} />}
          </TabsContent>

          <TabsContent value="realtime">
            {analysisData && <RealTimeMonitor data={analysisData} onAlert={addAlert} />}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
