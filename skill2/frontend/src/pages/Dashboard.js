/**
 * SkillForge AI - Dashboard Page
 * Main dashboard with overview and quick actions
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiAcademicCap,
  HiClock,
  HiTrendingUp,
  HiFire,
  HiPlay,
  HiChevronRight,
  HiCalendar,
  HiLightningBolt,
} from 'react-icons/hi';
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';
import { format, subDays, startOfDay } from 'date-fns';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { userAPI, studyPlanAPI } from '../services/api';

export default function Dashboard() {
  const { user } = useAuthStore();
  const { enrolledRoadmaps, fetchEnrolledRoadmaps, todaysPlan, fetchTodaysPlan } = useAppStore();
  const [stats, setStats] = useState(null);
  const [studyData, setStudyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        await Promise.all([
          fetchEnrolledRoadmaps(),
          fetchTodaysPlan(),
        ]);

        // Fetch analytics
        const analyticsRes = await userAPI.getAnalytics();
        setStats(analyticsRes.data.data);

        // Fetch study time for heatmap
        const studyTimeRes = await userAPI.getStudyTime('year');
        setStudyData(studyTimeRes.data.data?.dailyBreakdown || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [fetchEnrolledRoadmaps, fetchTodaysPlan]);

  const currentRoadmap = enrolledRoadmaps.find(r => r.isCurrent);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-dark-400 mt-1">
            Let's continue your learning journey today.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/ai/teacher" className="btn-primary">
            <HiLightningBolt className="w-5 h-5 mr-2" />
            Ask AI Teacher
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={HiAcademicCap}
          title="Active Roadmaps"
          value={enrolledRoadmaps.length}
          subtitle="of 3 max"
          color="primary"
        />
        <StatCard
          icon={HiClock}
          title="Study Time Today"
          value={`${stats?.todayMinutes || 0}m`}
          subtitle="minutes studied"
          color="accent"
        />
        <StatCard
          icon={HiFire}
          title="Current Streak"
          value={`${stats?.streak || 0}`}
          subtitle="days"
          color="orange"
        />
        <StatCard
          icon={HiTrendingUp}
          title="Weekly Progress"
          value={`${stats?.weeklyProgress || 0}%`}
          subtitle="completion rate"
          color="secondary"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Current Progress */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Roadmap Progress */}
          {currentRoadmap && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Current Roadmap</h2>
                <Link
                  to={`/roadmaps/${currentRoadmap.roadmap?._id}`}
                  className="text-primary-400 hover:text-primary-300 text-sm flex items-center"
                >
                  View Details
                  <HiChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="bg-dark-800 rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-secondary-500/20
                                  flex items-center justify-center text-primary-400">
                    <HiAcademicCap className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-white">{currentRoadmap.roadmap?.title}</h3>
                    <p className="text-dark-400 text-sm">{currentRoadmap.roadmap?.description}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-dark-400">Progress</span>
                    <span className="text-white font-medium">{currentRoadmap.progressPercentage || 0}%</span>
                  </div>
                  <div className="progress">
                    <div
                      className="progress-bar"
                      style={{ width: `${currentRoadmap.progressPercentage || 0}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-dark-500 mt-2">
                    <span>{currentRoadmap.completedTopics?.length || 0} topics completed</span>
                    <span>{currentRoadmap.roadmap?.topics?.length || 0} total topics</span>
                  </div>
                </div>

                <Link
                  to={`/roadmaps/${currentRoadmap.roadmap?._id}`}
                  className="btn-primary w-full mt-4"
                >
                  <HiPlay className="w-4 h-4 mr-2" />
                  Continue Learning
                </Link>
              </div>
            </motion.div>
          )}

          {/* Study Activity Heatmap */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6"
          >
            <h2 className="text-lg font-semibold text-white mb-4">Study Activity</h2>
            <div className="bg-dark-800 rounded-lg p-4 overflow-x-auto">
              <CalendarHeatmap
                startDate={subDays(new Date(), 365)}
                endDate={new Date()}
                values={studyData.map(d => ({
                  date: d.date,
                  count: d.minutes > 0 ? Math.min(Math.ceil(d.minutes / 30), 4) : 0
                }))}
                classForValue={(value) => {
                  if (!value || value.count === 0) return 'color-empty';
                  return `color-scale-${value.count}`;
                }}
                titleForValue={(value) => {
                  if (!value || !value.date) return 'No data';
                  return `${value.count * 30} minutes on ${format(new Date(value.date), 'MMM d, yyyy')}`;
                }}
                showWeekdayLabels
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-4 text-xs text-dark-400">
              <span>Less</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded bg-dark-800" />
                <div className="w-3 h-3 rounded bg-accent-500/30" />
                <div className="w-3 h-3 rounded bg-accent-500/50" />
                <div className="w-3 h-3 rounded bg-accent-500/70" />
                <div className="w-3 h-3 rounded bg-accent-500" />
              </div>
              <span>More</span>
            </div>
          </motion.div>
        </div>

        {/* Right Column - Today's Plan */}
        <div className="space-y-6">
          {/* Today's Study Plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Today's Plan</h2>
              <Link
                to="/study-plan"
                className="text-primary-400 hover:text-primary-300 text-sm flex items-center"
              >
                View All
                <HiChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {todaysPlan ? (
              <div className="space-y-3">
                {todaysPlan.assignedTopics?.slice(0, 5).map((item, index) => (
                  <div
                    key={item._id || index}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors
                      ${item.status === 'completed'
                        ? 'bg-accent-500/10 border border-accent-500/30'
                        : 'bg-dark-800 hover:bg-dark-700'
                      }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium
                      ${item.status === 'completed'
                        ? 'bg-accent-500 text-white'
                        : 'bg-dark-700 text-dark-400'
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${
                        item.status === 'completed' ? 'text-accent-400' : 'text-white'
                      }`}>
                        {item.topic?.title || 'Topic'}
                      </p>
                      <p className="text-dark-400 text-sm">
                        {item.estimatedDuration} min
                      </p>
                    </div>
                    {item.status !== 'completed' && (
                      <Link
                        to={`/topics/${item.topic?._id}`}
                        className="p-2 rounded-lg bg-primary-500/20 text-primary-400
                                   hover:bg-primary-500/30 transition-colors"
                      >
                        <HiPlay className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                ))}

                <div className="pt-3 border-t border-dark-700">
                  <div className="flex justify-between text-sm">
                    <span className="text-dark-400">Today's progress</span>
                    <span className="text-white font-medium">
                      {todaysPlan.summary?.completionPercentage || 0}%
                    </span>
                  </div>
                  <div className="progress mt-2">
                    <div
                      className="progress-bar bg-gradient-to-r from-accent-500 to-accent-400"
                      style={{ width: `${todaysPlan.summary?.completionPercentage || 0}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <HiCalendar className="w-12 h-12 text-dark-600 mx-auto mb-3" />
                <p className="text-dark-400 mb-4">No study plan for today</p>
                <Link to="/study-plan" className="btn-primary btn-sm">
                  Generate Plan
                </Link>
              </div>
            )}
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-6"
          >
            <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <QuickAction
                to="/ai/mentor"
                icon="💬"
                title="Chat with AI Mentor"
                description="Get career guidance"
              />
              <QuickAction
                to="/ai/interviewer"
                icon="🎯"
                title="Mock Interview"
                description="Practice for interviews"
              />
              <QuickAction
                to="/career"
                icon="📊"
                title="Analyze Profile"
                description="LeetCode, GitHub, Resume"
              />
              <QuickAction
                to="/languages"
                icon="💻"
                title="Learn Languages"
                description="Programming tutorials"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ icon: Icon, title, value, subtitle, color }) {
  const colorClasses = {
    primary: 'from-primary-500/20 to-primary-600/20 text-primary-400',
    accent: 'from-accent-500/20 to-accent-600/20 text-accent-400',
    orange: 'from-orange-500/20 to-orange-600/20 text-orange-400',
    secondary: 'from-secondary-500/20 to-secondary-600/20 text-secondary-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-5"
    >
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClasses[color]}
                        flex items-center justify-center`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-dark-400 text-sm">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          <p className="text-dark-500 text-xs">{subtitle}</p>
        </div>
      </div>
    </motion.div>
  );
}

// Quick Action Component
function QuickAction({ to, icon, title, description }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 p-3 rounded-lg bg-dark-800 hover:bg-dark-700
                 transition-colors group"
    >
      <span className="text-2xl">{icon}</span>
      <div className="flex-1">
        <p className="font-medium text-white group-hover:text-primary-400 transition-colors">
          {title}
        </p>
        <p className="text-dark-400 text-sm">{description}</p>
      </div>
      <HiChevronRight className="w-5 h-5 text-dark-500 group-hover:text-primary-400 transition-colors" />
    </Link>
  );
}
