import { Card, CardContent, CardHeader, CardTitle } from '@my-workspace/ui';
import { cn } from '@/lib/utils';

/**
 * Simple line chart component for displaying trends
 */
export interface LineChartProps {
  title: string;
  data: Array<{
    month: string;
    value: number;
  }>;
  className?: string;
  valueLabel?: string;
}

export function LineChart({ title, data, className, valueLabel = '' }: Readonly<LineChartProps>) {
  const maxValue = Math.max(...data.map((item) => item.value));
  const minValue = Math.min(...data.map((item) => item.value));
  const range = maxValue - minValue;

  const points = data
    .map((item, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - ((item.value - minValue) / range) * 100;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <Card className={cn('', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <svg
            viewBox="0 0 100 50"
            className="w-full h-32"
            preserveAspectRatio="none"
          >
            <polyline
              points={points}
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="0.5"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={`0,50 ${points} 100,50`}
              fill="hsl(var(--primary))"
              fillOpacity="0.1"
            />
          </svg>
          <div className="flex items-center justify-between text-sm">
            {data.slice(0, 6).map((item, index) => (
              <div key={index} className="text-center">
                <div className="text-muted-foreground">{item.month}</div>
                <div className="font-medium">
                  {item.value}
                  {valueLabel}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
