import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Briefcase, 
  TrendingUp, 
  DollarSign, 
  Users, 
  Building, 
  Trophy,
  MapPin,
  Clock,
  Target,
  Zap,
  RefreshCcw,
  Download,
  TrendingDown,
  Award
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Cell,
  Pie,
  Scatter,
  ScatterChart
} from 'recharts';
import { adminAPI, PlacementAnalytics } from '@/lib/adminApi';

const COMPANY_TYPE_COLORS = {
  'Tech Giant': '#3b82f6',
  'Startup': '#10b981',
  'Enterprise': '#8b5cf6',
  'Mid-size': '#f59e0b'
};

const AdminPlacementAnalytics: React.FC = () => {
  const [placementData, setPlacementData] = useState<PlacementAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    loadPlacementData();
  }, []);

  const loadPlacementData = async () => {
    try {
      setRefreshing(true);
      const data = await adminAPI.getPlacementAnalytics();
      setPlacementData(data);
    } catch (error) {
      console.error('Failed to load placement analytics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const exportData = () => {
    if (placementData) {
      const dataStr = JSON.stringify(placementData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `placement-analytics-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
    }
  };

  const formatSalary = (amount: number) => {
    if (amount >= 100000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    }
    return `$${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!placementData) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Placement Analytics Data</h3>
          <Button onClick={loadPlacementData}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Placement Analytics</h1>
          <p className="text-gray-500 mt-1">Job placement success and salary insights</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={loadPlacementData}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportData}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Key Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Placements</CardTitle>
            <Briefcase className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{placementData.summary.totalPlacements.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {placementData.summary.placementRate.toFixed(1)}% success rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Salary</CardTitle>
            <DollarSign className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatSalary(placementData.summary.avgSalary)}</div>
            <p className="text-xs text-muted-foreground">
              Median: {formatSalary(placementData.summary.medianSalary)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Company</CardTitle>
            <Building className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">{placementData.topCompanies[0]?.name || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">
              {placementData.topCompanies[0]?.placements || 0} placements
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Time to Hire</CardTitle>
            <Clock className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{placementData.summary.avgTimeToHire}</div>
            <p className="text-xs text-muted-foreground">
              Days from application
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="companies">Companies</TabsTrigger>
          <TabsTrigger value="salaries">Salaries</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Company Type Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="w-5 h-5 text-blue-500" />
                  Placements by Company Type
                </CardTitle>
                <CardDescription>Distribution across different company categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={placementData.companyTypes}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="placements"
                        label={({ type, placements }) => `${type}: ${placements}`}
                      >
                        {placementData.companyTypes.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COMPANY_TYPE_COLORS[entry.type as keyof typeof COMPANY_TYPE_COLORS] || '#8884d8'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [value, 'Placements']} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Salary Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  Salary Trends
                </CardTitle>
                <CardDescription>Monthly average placement salaries</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={placementData.salaryTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <YAxis 
                        tickFormatter={(value) => formatSalary(value)}
                      />
                      <Tooltip 
                        labelFormatter={(value) => new Date(value).toLocaleDateString()}
                        formatter={(value) => [formatSalary(value as number), 'Average Salary']}
                      />
                      <Area
                        type="monotone"
                        dataKey="avgSalary"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Placement Success Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="text-3xl font-bold text-green-600">
                      {placementData.summary.placementRate.toFixed(1)}%
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {placementData.summary.totalPlacements} of {Math.round(placementData.summary.totalPlacements / (placementData.summary.placementRate / 100))} candidates
                    </p>
                  </div>
                  <Target className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Salary Range</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Min:</span>
                    <span className="font-medium">$65K</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Avg:</span>
                    <span className="font-medium">{formatSalary(placementData.summary.avgSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Max:</span>
                    <span className="font-medium">$280K</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Top Hiring Month</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="text-xl font-bold">October</div>
                    <p className="text-sm text-muted-foreground">
                      142 placements
                    </p>
                  </div>
                  <Trophy className="w-8 h-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Companies Tab */}
        <TabsContent value="companies" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Companies */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-500" />
                  Top Hiring Companies
                </CardTitle>
                <CardDescription>Companies with most placements</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {placementData.topCompanies.map((company, index) => (
                    <div
                      key={company.name}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <h3 className="font-medium">{company.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {company.placements} placements
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatSalary(company.avgSalary)}</div>
                        <p className="text-xs text-muted-foreground">Avg Salary</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Company Type Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                  Company Type Performance
                </CardTitle>
                <CardDescription>Average salaries by company type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={placementData.companyTypes}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="type" />
                      <YAxis tickFormatter={(value) => formatSalary(value)} />
                      <Tooltip 
                        formatter={(value) => [formatSalary(value as number), 'Average Salary']}
                      />
                      <Bar 
                        dataKey="avgSalary" 
                        fill="#3b82f6"
                        name="Average Salary"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Salaries Tab */}
        <TabsContent value="salaries" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-500" />
                Salary Analysis
              </CardTitle>
              <CardDescription>Historical salary trends and projections</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={placementData.salaryTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis 
                      tickFormatter={(value) => formatSalary(value)}
                    />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      formatter={(value, name) => [
                        formatSalary(value as number), 
                        name === 'avgSalary' ? 'Average Salary' : 'Placements'
                      ]}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="avgSalary"
                      stroke="#10b981"
                      strokeWidth={3}
                      name="Average Salary"
                    />
                    <Line
                      type="monotone"
                      dataKey="placements"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      name="Placement Count"
                      yAxisId="right"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills Tab */}
        <TabsContent value="skills" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-500" />
                Skills Impact on Placement
              </CardTitle>
              <CardDescription>Correlation between skills and placement success/salary</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {placementData.skillCorrelation.map((skill, index) => (
                  <div
                    key={skill.skill}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-100 text-purple-600 text-sm font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-medium">{skill.skill}</h3>
                        <p className="text-sm text-muted-foreground">
                          {skill.placementRate.toFixed(1)}% placement rate
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatSalary(skill.avgSalary)}</div>
                      <p className="text-xs text-muted-foreground">Average Salary</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                Placement Trends
              </CardTitle>
              <CardDescription>Historical placement volume and success rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={placementData.salaryTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      formatter={(value) => [value, 'Placements']}
                    />
                    <Area
                      type="monotone"
                      dataKey="placements"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPlacementAnalytics;
