import { Card, CardContent, CardHeader, CardTitle } from '@my-workspace/ui';
import { cn } from '@/lib/utils';

/**
 * Simple bar chart component for displaying data
 */
export interface BarChartProps {
  title: string;
  data: Array<{
    name: string;
    value: number;
    percentage?: number;
  }>;
  className?: string;
}

export function BarChart({ title, data, className }: Readonly<BarChartProps>) {
  const maxValue = Math.max(...data.map((item) => item.value));

  return (
    <Card className={cn('', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map((item, index) => (
            <div key={index} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{item.name}</span>
                <span className="text-muted-foreground">
                  {item.value} {item.percentage && `(${item.percentage}%)`}
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
