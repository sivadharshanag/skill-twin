import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Server, 
  Database, 
  Activity, 
  Clock, 
  AlertCircle, 
  CheckCircle, 
  Zap, 
  HardDrive, 
  Cpu, 
  MemoryStick,
  Globe,
  RefreshCcw,
  AlertTriangle
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { adminAPI } from '@/lib/adminApi';

interface SystemHealth {
  server: {
    status: 'healthy' | 'warning' | 'critical';
    uptime: number;
    cpu: number;
    memory: number;
    disk: number;
    lastRestart: string;
  };
  database: {
    status: 'healthy' | 'warning' | 'critical';
    connections: number;
    queryTime: number;
    cacheHitRate: number;
    size: number;
  };
  api: {
    responseTime: number;
    errorRate: number;
    requestsPerMinute: number;
    activeEndpoints: number;
  };
  realTimeMetrics: {
    timestamp: string;
    cpu: number;
    memory: number;
    responseTime: number;
    requests: number;
  }[];
}

const AdminSystemMonitor: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadSystemHealth();
    
    if (autoRefresh) {
      const interval = setInterval(loadSystemHealth, 5000); // Refresh every 5 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadSystemHealth = async () => {
    try {
      const data = await adminAPI.getSystemHealth();
      setSystemHealth(data);
    } catch (error) {
      console.error('Failed to load system health:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'healthy': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'critical': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'critical': return <AlertCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!systemHealth) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load system health</h3>
          <Button onClick={loadSystemHealth}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Monitor</h1>
          <p className="text-gray-500 mt-1">Real-time system health and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className="flex items-center gap-2"
          >
            <RefreshCcw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            {autoRefresh ? 'Auto Refresh ON' : 'Auto Refresh OFF'}
          </Button>
          <Button variant="outline" size="sm" onClick={loadSystemHealth}>
            <RefreshCcw className="w-4 h-4 mr-2" />
            Refresh Now
          </Button>
        </div>
      </div>

      {/* System Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Server Health */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Server Health</CardTitle>
            <Server className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-3">
              {getStatusIcon(systemHealth.server.status)}
              <span className={`text-sm font-medium ${getStatusColor(systemHealth.server.status)}`}>
                {systemHealth.server.status.toUpperCase()}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Uptime:</span>
                <span className="font-medium">{formatUptime(systemHealth.server.uptime)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>CPU Usage:</span>
                <span className="font-medium">{systemHealth.server.cpu}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Memory:</span>
                <span className="font-medium">{systemHealth.server.memory}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Disk Usage:</span>
                <span className="font-medium">{systemHealth.server.disk}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Database Health */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Database Health</CardTitle>
            <Database className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-3">
              {getStatusIcon(systemHealth.database.status)}
              <span className={`text-sm font-medium ${getStatusColor(systemHealth.database.status)}`}>
                {systemHealth.database.status.toUpperCase()}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Connections:</span>
                <span className="font-medium">{systemHealth.database.connections}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Avg Query Time:</span>
                <span className="font-medium">{systemHealth.database.queryTime}ms</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Cache Hit Rate:</span>
                <span className="font-medium">{systemHealth.database.cacheHitRate}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>DB Size:</span>
                <span className="font-medium">{formatBytes(systemHealth.database.size)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Performance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Performance</CardTitle>
            <Globe className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Response Time:</span>
                <Badge variant={systemHealth.api.responseTime < 200 ? "default" : "destructive"}>
                  {systemHealth.api.responseTime}ms
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Error Rate:</span>
                <Badge variant={systemHealth.api.errorRate < 5 ? "default" : "destructive"}>
                  {systemHealth.api.errorRate}%
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Requests/min:</span>
                <span className="font-medium">{systemHealth.api.requestsPerMinute.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Active Endpoints:</span>
                <span className="font-medium">{systemHealth.api.activeEndpoints}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU & Memory Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-blue-500" />
              System Resources
            </CardTitle>
            <CardDescription>Real-time CPU and memory usage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={systemHealth.realTimeMetrics}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={(value) => new Date(value).toLocaleTimeString()}
                  />
                  <YAxis domain={[0, 100]} />
                  <Tooltip 
                    labelFormatter={(value) => new Date(value).toLocaleString()}
                    formatter={(value, name) => [`${value}%`, name === 'cpu' ? 'CPU' : 'Memory']}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cpu" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    name="cpu"
                    dot={false}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="memory" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    name="memory"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* API Response Time & Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-500" />
              API Performance
            </CardTitle>
            <CardDescription>Response time and request volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={systemHealth.realTimeMetrics}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={(value) => new Date(value).toLocaleTimeString()}
                  />
                  <YAxis yAxisId="left" orientation="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip 
                    labelFormatter={(value) => new Date(value).toLocaleString()}
                    formatter={(value, name) => [
                      name === 'responseTime' ? `${value}ms` : value,
                      name === 'responseTime' ? 'Response Time' : 'Requests'
                    ]}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="responseTime"
                    stackId="1"
                    stroke="#8b5cf6"
                    fill="#8b5cf6"
                    fillOpacity={0.3}
                    name="responseTime"
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="requests"
                    stackId="2"
                    stroke="#f59e0b"
                    fill="#f59e0b"
                    fillOpacity={0.3}
                    name="requests"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminSystemMonitor;
