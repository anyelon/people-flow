import { Users, Building2, Clock, TrendingDown } from 'lucide-react';
import { StatCard } from './components/stat-card';
import { LineChart } from './components/line-chart';
import { BarChart } from './components/bar-chart';
import { DataTable } from './components/data-table';
import {
  sampleDashboardStats,
  sampleEmployeeTrend,
  sampleTurnoverTrend,
  sampleDepartmentData,
  samplePerformanceData,
} from '@/lib/sample-data';

/**
 * Admin dashboard page
 * Displays analytics widgets with charts, stats, and employee data
 */
export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container py-6">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here&apos;s your people analytics overview.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="container py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Employees"
            value={sampleDashboardStats.totalEmployees}
            icon={Users}
            trend={{
              value: 5.2,
              isPositive: true,
            }}
          />
          <StatCard
            title="Departments"
            value={sampleDashboardStats.totalDepartments}
            icon={Building2}
          />
          <StatCard
            title="Avg Tenure"
            value={`${sampleDashboardStats.avgTenure} years`}
            icon={Clock}
            trend={{
              value: 2.1,
              isPositive: true,
            }}
          />
          <StatCard
            title="Turnover Rate"
            value={`${sampleDashboardStats.turnoverRate}%`}
            icon={TrendingDown}
            trend={{
              value: 1.8,
              isPositive: false,
            }}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <LineChart
            title="Employee Growth Trend"
            data={sampleEmployeeTrend}
          />
          <LineChart
            title="Turnover Rate Trend"
            data={sampleTurnoverTrend}
            valueLabel="%"
          />
        </div>

        {/* Department Distribution & Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChart
            title="Employees by Department"
            data={sampleDepartmentData.map((dept) => ({
              name: dept.name,
              value: dept.count,
              percentage: dept.percentage,
            }))}
          />
          <DataTable
            title="Top Performers"
            data={samplePerformanceData}
          />
        </div>
      </div>
    </div>
  );
}
