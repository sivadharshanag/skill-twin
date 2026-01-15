import { useMemo } from 'react';
import { cn } from '../../lib/utils';

interface ContributionDay {
  date: string;
  count: number;
}

interface ConsistencyCalendarProps {
  contributions: ContributionDay[];
  platform: 'github' | 'leetcode';
  currentStreak?: number;
  longestStreak?: number;
  className?: string;
}

export function ConsistencyCalendar({
  contributions,
  platform,
  currentStreak = 0,
  longestStreak = 0,
  className,
}: ConsistencyCalendarProps) {
  // Process contributions into weeks
  const weeks = useMemo(() => {
    if (!contributions || contributions.length === 0) return [];

    // Get last 365 days
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 364);

    // Create array of all days in the last year
    const allDays: ContributionDay[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const existing = contributions.find((c) => c.date === dateStr);
      
      allDays.push({
        date: dateStr,
        count: existing?.count || 0,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Group by weeks (starting on Sunday)
    const weekGroups: ContributionDay[][] = [];
    let currentWeek: ContributionDay[] = [];

    allDays.forEach((day) => {
      const dayOfWeek = new Date(day.date).getDay();
      
      if (dayOfWeek === 0 && currentWeek.length > 0) {
        weekGroups.push(currentWeek);
        currentWeek = [];
      }
      
      currentWeek.push(day);
    });

    if (currentWeek.length > 0) {
      weekGroups.push(currentWeek);
    }

    return weekGroups;
  }, [contributions]);

  // Get color for contribution count
  const getColor = (count: number) => {
    if (count === 0) return 'bg-gray-100 dark:bg-gray-800';
    if (platform === 'github') {
      if (count >= 10) return 'bg-green-600';
      if (count >= 5) return 'bg-green-500';
      if (count >= 2) return 'bg-green-400';
      return 'bg-green-300';
    } else {
      // LeetCode
      if (count >= 5) return 'bg-amber-600';
      if (count >= 3) return 'bg-amber-500';
      if (count >= 2) return 'bg-amber-400';
      return 'bg-amber-300';
    }
  };

  // Get month labels
  const monthLabels = useMemo(() => {
    if (weeks.length === 0) return [];
    
    const labels: { month: string; weekIndex: number }[] = [];
    let lastMonth = '';

    weeks.forEach((week, index) => {
      if (week.length > 0) {
        const date = new Date(week[0].date);
        const month = date.toLocaleDateString('en-US', { month: 'short' });
        
        if (month !== lastMonth) {
          labels.push({ month, weekIndex: index });
          lastMonth = month;
        }
      }
    });

    return labels;
  }, [weeks]);

  const totalContributions = contributions.reduce((sum, day) => sum + day.count, 0);

  const platformColors = {
    github: {
      border: 'border-green-500',
      text: 'text-green-600 dark:text-green-400',
      icon: '🟢',
    },
    leetcode: {
      border: 'border-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      icon: '🟡',
    },
  };

  const colors = platformColors[platform];

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{colors.icon}</span>
          <h3 className="font-semibold capitalize">{platform} Activity</h3>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="text-muted-foreground">
            <span className="font-medium text-foreground">{totalContributions}</span>{' '}
            {platform === 'github' ? 'contributions' : 'submissions'}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-4 text-sm">
        <div className={cn('flex items-center gap-2', colors.text)}>
          <span className="text-xl">🔥</span>
          <div>
            <div className="font-semibold">{currentStreak} days</div>
            <div className="text-xs text-muted-foreground">Current streak</div>
          </div>
        </div>
        <div className={cn('flex items-center gap-2', colors.text)}>
          <span className="text-xl">⭐</span>
          <div>
            <div className="font-semibold">{longestStreak} days</div>
            <div className="text-xs text-muted-foreground">Longest streak</div>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="relative overflow-x-auto">
        <div className="inline-block min-w-full">
          {/* Day labels (left side) */}
          <div className="mb-2 flex items-start gap-2">
            <div className="flex flex-col gap-[3px] text-[9px] text-muted-foreground pr-1">
              <div className="h-[10px]">Mon</div>
              <div className="h-[10px]"></div>
              <div className="h-[10px]">Wed</div>
              <div className="h-[10px]"></div>
              <div className="h-[10px]">Fri</div>
              <div className="h-[10px]"></div>
              <div className="h-[10px]">Sun</div>
            </div>

            {/* Calendar grid with month labels */}
            <div className="flex-1">
              {/* Month labels */}
              <div className="mb-1 flex">
                {monthLabels.map((label, idx) => (
                  <div
                    key={label.month + label.weekIndex}
                    style={{ 
                      width: `${((idx < monthLabels.length - 1 ? monthLabels[idx + 1].weekIndex : weeks.length) - label.weekIndex) * 13}px`,
                      minWidth: '30px'
                    }}
                    className="text-[10px] text-muted-foreground"
                  >
                    {label.month}
                  </div>
                ))}
              </div>

              {/* Contribution grid */}
              <div className="flex gap-[3px]">
                {weeks.map((week, weekIndex) => (
                  <div key={weekIndex} className="flex flex-col gap-[3px]">
                    {week.map((day) => {
                      const date = new Date(day.date);
                      const formattedDate = date.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      });

                      return (
                        <div
                          key={day.date}
                          className={cn(
                            'h-[10px] w-[10px] rounded-sm transition-all cursor-pointer',
                            'hover:ring-1 hover:ring-offset-1 hover:ring-current',
                            getColor(day.count)
                          )}
                          title={`${day.count} ${
                            platform === 'github' ? 'contributions' : 'submissions'
                          } on ${formattedDate}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="text-[10px]">
              {contributions.length > 0 ? 'Last 12 months' : 'No data available'}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px]">Less</span>
              <div className="flex gap-1">
                <div className="h-[10px] w-[10px] rounded-sm bg-gray-100 dark:bg-gray-800 border border-border" />
                <div className={cn('h-[10px] w-[10px] rounded-sm', platform === 'github' ? 'bg-green-300' : 'bg-amber-300')} />
                <div className={cn('h-[10px] w-[10px] rounded-sm', platform === 'github' ? 'bg-green-400' : 'bg-amber-400')} />
                <div className={cn('h-[10px] w-[10px] rounded-sm', platform === 'github' ? 'bg-green-500' : 'bg-amber-500')} />
                <div className={cn('h-[10px] w-[10px] rounded-sm', platform === 'github' ? 'bg-green-600' : 'bg-amber-600')} />
              </div>
              <span className="text-[10px]">More</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
