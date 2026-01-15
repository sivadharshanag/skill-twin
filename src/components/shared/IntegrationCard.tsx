import { useState } from 'react';
import { Button } from '../ui/button';
import { Github, Code2, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ConsistencyCalendar } from './ConsistencyCalendar';

interface IntegrationCardProps {
  platform: 'github' | 'leetcode';
  connected: boolean;
  username?: string;
  stats?: any;
  contributions?: Array<{ date: string; count: number }>;
  currentStreak?: number;
  longestStreak?: number;
  onConnect: () => void;
  onDisconnect: () => void;
  onSync: () => void;
  loading?: boolean;
}

export function IntegrationCard({
  platform,
  connected,
  username,
  stats,
  contributions = [],
  currentStreak = 0,
  longestStreak = 0,
  onConnect,
  onDisconnect,
  onSync,
  loading = false,
}: IntegrationCardProps) {
  const [showCalendar, setShowCalendar] = useState(true);

  const platformConfig = {
    github: {
      name: 'GitHub',
      icon: Github,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-50 dark:bg-green-950',
      borderColor: 'border-green-200 dark:border-green-800',
      stats: stats
        ? [
            { label: 'Repositories', value: stats.repos || 0 },
            { label: 'Contributions', value: stats.contributions || 0 },
            { label: 'Followers', value: stats.followers || 0 },
          ]
        : [],
    },
    leetcode: {
      name: 'LeetCode',
      icon: Code2,
      color: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950',
      borderColor: 'border-amber-200 dark:border-amber-800',
      stats: stats
        ? [
            { label: 'Problems Solved', value: stats.solved || 0 },
            { label: 'Easy', value: stats.easy || 0 },
            { label: 'Medium', value: stats.medium || 0 },
            { label: 'Hard', value: stats.hard || 0 },
          ]
        : [],
    },
  };

  const config = platformConfig[platform];
  const Icon = config.icon;

  if (!connected) {
    return (
      <div
        className={cn(
          'rounded-lg border-2 border-dashed p-6 transition-all',
          config.borderColor,
          config.bgColor
        )}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('rounded-lg p-2', config.color)}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold">{config.name}</h3>
              <p className="text-sm text-muted-foreground">
                Not connected
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <p className="mb-4 text-sm text-muted-foreground">
            Connect your {config.name} account to automatically track your coding activity
            and showcase your consistency.
          </p>
          <Button
            onClick={onConnect}
            disabled={loading}
            className={cn('w-full', config.color)}
            variant="outline"
          >
            <Icon className="mr-2 h-4 w-4" />
            Connect {config.name}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('rounded-lg border p-6', config.borderColor)}>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={cn('rounded-lg p-2', config.color, config.bgColor)}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">{config.name}</h3>
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                Connected
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>@{username}</span>
              <a
                href={
                  platform === 'github'
                    ? `https://github.com/${username}`
                    : `https://leetcode.com/${username}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onSync}
            disabled={loading}
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onDisconnect}
            disabled={loading}
          >
            <XCircle className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stats */}
      {config.stats.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {config.stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className={cn('text-2xl font-bold', config.color)}>
                {stat.value}
              </div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Calendar */}
      {showCalendar && contributions.length > 0 && (
        <ConsistencyCalendar
          contributions={contributions}
          platform={platform}
          currentStreak={currentStreak}
          longestStreak={longestStreak}
        />
      )}
    </div>
  );
}
