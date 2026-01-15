import { Card, CardContent, CardHeader, CardTitle } from '@my-workspace/ui';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PerformanceData } from '@/lib/types';

/**
 * Data table component for displaying employee performance
 */
export interface DataTableProps {
  title: string;
  data: PerformanceData[];
  className?: string;
}

export function DataTable({ title, data, className }: Readonly<DataTableProps>) {
  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <ArrowUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <ArrowDown className="h-4 w-4 text-red-600" />;
      case 'stable':
        return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-3 text-left text-sm font-medium">Employee</th>
                <th className="p-3 text-left text-sm font-medium">Department</th>
                <th className="p-3 text-left text-sm font-medium">Score</th>
                <th className="p-3 text-left text-sm font-medium">Trend</th>
              </tr>
            </thead>
            <tbody>
              {data.map((employee) => (
                <tr key={employee.employeeId} className="border-b last:border-0">
                  <td className="p-3 text-sm">{employee.name}</td>
                  <td className="p-3 text-sm text-muted-foreground">
                    {employee.department}
                  </td>
                  <td className="p-3 text-sm">
                    <span className="font-medium">{employee.score}</span>
                    <span className="text-muted-foreground">/100</span>
                  </td>
                  <td className="p-3">{getTrendIcon(employee.trend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
