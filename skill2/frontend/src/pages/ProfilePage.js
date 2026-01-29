/**
 * SkillForge AI - Profile Page
 * User profile with stats, achievements, and activity
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  HiUser, HiMail, HiCalendar, HiClock, HiAcademicCap,
  HiFire, HiTrendingUp, HiBadgeCheck, HiPencil, HiUpload, HiTrash, HiDocumentDownload, HiEye,
  HiCheckCircle, HiXCircle, HiRefresh, HiCog
} from 'react-icons/hi';
import { useNavigate } from 'react-router-dom';
import { userAPI, rolesAPI, careerAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, updatePreferences } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [careerData, setCareerData] = useState({
    leetcodeUsername: '',
    githubUsername: ''
  });
  const [verification, setVerification] = useState({
    leetcode: { status: 'idle', message: '' }, // idle, verifying, valid, invalid
    github: { status: 'idle', message: '' }
  });
  const [isSavingCareer, setIsSavingCareer] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [isSavingResume, setIsSavingResume] = useState(false);
  const [verificationTimers, setVerificationTimers] = useState({
    leetcode: null,
    github: null
  });
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    bio: ''
  });
  const [editingOnboarding, setEditingOnboarding] = useState(false);
  const [onboardingData, setOnboardingData] = useState({
    targetRole: '',
    skillLevel: '',
    dailyStudyTime: 60,
    preferredLanguage: 'english'
  });
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    fetchData();
    fetchRoles();
  }, []);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || ''
      });
      setOnboardingData({
        targetRole: user.preferences?.targetRole?._id || user.preferences?.targetRole || '',
        skillLevel: user.preferences?.skillLevel || 'beginner',
        dailyStudyTime: (user.preferences?.dailyStudyTime || 1) * 60,
        preferredLanguage: user.preferences?.preferredLanguage || 'english'
      });
    }
  }, [user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, careerRes] = await Promise.allSettled([
        userAPI.getAnalytics(),
        userAPI.getCareerData()
      ]);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data.data);
      }

      if (careerRes.status === 'fulfilled') {
        const career = careerRes.value.data.data;
        setCareerData({
          leetcodeUsername: career?.leetcodeUsername || '',
          githubUsername: career?.githubUsername || ''
        });
        setResumeUrl(career?.resumeUrl || '');
      }
    } catch (error) {
      console.error('Failed to fetch profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await rolesAPI.getAll({ limit: 100 });
      setRoles(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    }
  };

  const handleSaveOnboarding = async () => {
    try {
      const preferences = {
        targetRole: onboardingData.targetRole,
        skillLevel: onboardingData.skillLevel,
        dailyStudyTime: Math.round(onboardingData.dailyStudyTime / 60),
        preferredLanguage: onboardingData.preferredLanguage
      };
      
      await updatePreferences(preferences);
      setEditingOnboarding(false);
      toast.success('Preferences updated successfully!');
    } catch (error) {
      toast.error('Failed to update preferences');
    }
  };

  const handleSaveCareer = async () => {
    // Check if usernames are provided and verified
    if (careerData.leetcodeUsername) {
      if (verification.leetcode.status !== 'valid') {
        toast.error('Please verify your LeetCode username first');
        return;
      }
    }

    if (careerData.githubUsername) {
      if (verification.github.status !== 'valid') {
        toast.error('Please verify your GitHub username first');
        return;
      }
    }

    // At least one username should be provided
    if (!careerData.leetcodeUsername && !careerData.githubUsername) {
      toast.error('Please provide at least one username (LeetCode or GitHub)');
      return;
    }

    try {
      setIsSavingCareer(true);
      // Save career data to user profile
      await userAPI.updateCareerData(careerData);
      
      // Trigger fresh analyses with the new usernames
      if (careerData.leetcodeUsername) {
        careerAPI.analyzeLeetCode({ username: careerData.leetcodeUsername }).catch(err => {
          console.warn('Failed to re-analyze LeetCode:', err);
        });
      }
      
      if (careerData.githubUsername) {
        careerAPI.analyzeGitHub({ username: careerData.githubUsername }).catch(err => {
          console.warn('Failed to re-analyze GitHub:', err);
        });
      }
      
      toast.success('Career profiles updated successfully! Analyses will refresh shortly.');
    } catch (error) {
      toast.error('Failed to update career profiles');
    } finally {
      setIsSavingCareer(false);
    }
  };

  const verifyLeetCodeUsername = async (usernameToVerify = null) => {
    // Check if usernameToVerify is a string (not an event object from button click)
    const usernameValue = (typeof usernameToVerify === 'string' && usernameToVerify)
      ? usernameToVerify
      : careerData.leetcodeUsername;

    const username = usernameValue?.trim?.() || '';
    if (!username) {
      setVerification(prev => ({
        ...prev,
        leetcode: { status: 'idle', message: '' }
      }));
      return;
    }

    setVerification(prev => ({
      ...prev,
      leetcode: { status: 'verifying', message: 'Checking...' }
    }));

    try {
      const response = await userAPI.verifyLeetCode({ username });

      if (response.data.success && response.data.data.valid) {
        const { totalSolved } = response.data.data;

        setVerification(prev => ({
          ...prev,
          leetcode: {
            status: 'valid',
            message: `✓ User found (${totalSolved} problems solved)`
          }
        }));
        toast.success(`LeetCode user "${username}" verified!`);
      } else {
        setVerification(prev => ({
          ...prev,
          leetcode: { status: 'invalid', message: '✗ User not found on LeetCode' }
        }));
        toast.error(`LeetCode user "${username}" not found`);
      }
    } catch (error) {
      console.error('LeetCode verification error:', error);
      setVerification(prev => ({
        ...prev,
        leetcode: { status: 'invalid', message: '✗ Unable to verify. Please try again.' }
      }));
      toast.error('Failed to verify LeetCode username. Please check your connection.');
    }
  };

  const verifyGitHubUsername = async (usernameToVerify = null) => {
    // Check if usernameToVerify is a string (not an event object from button click)
    const usernameValue = (typeof usernameToVerify === 'string' && usernameToVerify)
      ? usernameToVerify
      : careerData.githubUsername;

    const username = usernameValue?.trim?.() || '';
    if (!username) {
      setVerification(prev => ({
        ...prev,
        github: { status: 'idle', message: '' }
      }));
      return;
    }

    setVerification(prev => ({
      ...prev,
      github: { status: 'verifying', message: 'Checking...' }
    }));

    try {
      const response = await userAPI.verifyGitHub({ username });

      if (response.data.success && response.data.data.valid) {
        const { publicRepos, followers } = response.data.data;

        setVerification(prev => ({
          ...prev,
          github: {
            status: 'valid',
            message: `✓ User found (${publicRepos} repos, ${followers} followers)`
          }
        }));
        toast.success(`GitHub user "${username}" verified!`);
      } else {
        setVerification(prev => ({
          ...prev,
          github: { status: 'invalid', message: '✗ User not found on GitHub' }
        }));
        toast.error(`GitHub user "${username}" not found`);
      }
    } catch (error) {
      console.error('GitHub verification error:', error);
      if (error.response?.status === 404) {
        setVerification(prev => ({
          ...prev,
          github: { status: 'invalid', message: '✗ User not found on GitHub' }
        }));
        toast.error(`GitHub user "${username}" not found`);
      } else {
        setVerification(prev => ({
          ...prev,
          github: { status: 'invalid', message: '✗ Unable to verify. Please try again.' }
        }));
        toast.error('Failed to verify GitHub username. Please check your connection.');
      }
    }
  };

  // Auto-verify on username change with debounce
  const handleLeetCodeUsernameChange = (value) => {
    setCareerData({ ...careerData, leetcodeUsername: value });
    setVerification(prev => ({ ...prev, leetcode: { status: 'idle', message: '' } }));

    // Clear existing timer
    if (verificationTimers.leetcode) {
      clearTimeout(verificationTimers.leetcode);
    }

    // Set new timer for auto-verification after 2 seconds of no typing
    if (value.trim()) {
      const timer = setTimeout(() => {
        verifyLeetCodeUsername(value);
      }, 2000);
      setVerificationTimers(prev => ({ ...prev, leetcode: timer }));
    }
  };

  const handleGitHubUsernameChange = (value) => {
    setCareerData({ ...careerData, githubUsername: value });
    setVerification(prev => ({ ...prev, github: { status: 'idle', message: '' } }));

    // Clear existing timer
    if (verificationTimers.github) {
      clearTimeout(verificationTimers.github);
    }

    // Set new timer for auto-verification after 2 seconds of no typing
    if (value.trim()) {
      const timer = setTimeout(() => {
        verifyGitHubUsername(value);
      }, 2000);
      setVerificationTimers(prev => ({ ...prev, github: timer }));
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    setResumeFile(file);

    try {
      setIsSavingResume(true);
      const formData = new FormData();
      formData.append('resume', file);

      await userAPI.updateCareerData({
        ...careerData,
        resumeFile: file
      });

      setResumeUrl(URL.createObjectURL(file));
      toast.success('Resume uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload resume');
    } finally {
      setIsSavingResume(false);
    }
  };

  const handleRemoveResume = async () => {
    try {
      setIsSavingResume(true);
      await userAPI.updateCareerData({
        ...careerData,
        resumeUrl: ''
      });
      setResumeUrl('');
      setResumeFile(null);
      toast.success('Resume removed');
    } catch (error) {
      toast.error('Failed to remove resume');
    } finally {
      setIsSavingResume(false);
    }
  };

  const handleSave = async () => {
    try {
      await updateProfile(formData);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Avatar */}
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500
                          flex items-center justify-center text-4xl font-bold text-white overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            {stats?.streak > 0 && (
              <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white
                            px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1">
                <HiFire className="w-3 h-3" />
                {stats.streak}
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 text-center sm:text-left">
            {editing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  placeholder="Your name"
                />
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="input"
                  rows={2}
                  placeholder="Tell us about yourself..."
                />
                <div className="flex gap-2">
                  <button onClick={handleSave} className="btn-primary">
                    Save
                  </button>
                  <button onClick={() => setEditing(false)} className="btn-ghost">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                  <h1 className="text-2xl font-bold text-white">{user?.name}</h1>
                  {user?.isAdmin && (
                    <span className="badge badge-danger">Admin</span>
                  )}
                </div>
                <p className="text-dark-400 flex items-center justify-center sm:justify-start gap-2">
                  <HiMail className="w-4 h-4" />
                  {user?.email}
                </p>
                {user?.bio && (
                  <p className="text-dark-300 mt-2">{user.bio}</p>
                )}
                <div className="flex items-center justify-center sm:justify-start gap-4 mt-3 text-sm text-dark-500">
                  <span className="flex items-center gap-1">
                    <HiCalendar className="w-4 h-4" />
                    Joined {new Date(user?.createdAt).toLocaleDateString('en-US', {
                      month: 'short', year: 'numeric'
                    })}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiBadgeCheck className="w-4 h-4" />
                    {user?.role?.title || 'Learner'}
                  </span>
                </div>
                <button
                  onClick={() => setEditing(true)}
                  className="btn-ghost mt-3 text-sm"
                >
                  <HiPencil className="w-4 h-4 mr-1" />
                  Edit Profile
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Learning Preferences */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <HiCog className="w-5 h-5" />
            Learning Preferences
          </h2>
          {!editingOnboarding && (
            <button
              onClick={() => setEditingOnboarding(true)}
              className="btn-ghost text-sm"
            >
              <HiPencil className="w-4 h-4 mr-1" />
              Edit
            </button>
          )}
        </div>

        {editingOnboarding ? (
          <div className="space-y-4">
            {/* Target Role */}
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                Target Role
              </label>
              <select
                value={onboardingData.targetRole}
                onChange={(e) => setOnboardingData({ ...onboardingData, targetRole: e.target.value })}
                className="input"
              >
                <option value="">Select a role</option>
                {roles.map((role) => (
                  <option key={role._id} value={role._id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Skill Level */}
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                Skill Level
              </label>
              <select
                value={onboardingData.skillLevel}
                onChange={(e) => setOnboardingData({ ...onboardingData, skillLevel: e.target.value })}
                className="input"
              >
                <option value="beginner">🌱 Beginner - Just starting out</option>
                <option value="intermediate">🌿 Intermediate - 1-2 years experience</option>
                <option value="advanced">🌳 Advanced - 3+ years experience</option>
              </select>
            </div>

            {/* Daily Study Time */}
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                Daily Study Time
              </label>
              <select
                value={onboardingData.dailyStudyTime}
                onChange={(e) => setOnboardingData({ ...onboardingData, dailyStudyTime: parseInt(e.target.value) })}
                className="input"
              >
                <option value="30">30 minutes - Light learning</option>
                <option value="60">1 hour - Balanced approach</option>
                <option value="90">1.5 hours - Serious learner</option>
                <option value="120">2+ hours - Intensive study</option>
              </select>
            </div>

            {/* Preferred Language */}
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                Preferred Video Language
              </label>
              <select
                value={onboardingData.preferredLanguage}
                onChange={(e) => setOnboardingData({ ...onboardingData, preferredLanguage: e.target.value })}
                className="input"
              >
                <option value="english">🇺🇸 English</option>
                <option value="tamil">🇮🇳 Tamil</option>
                <option value="hindi">🇮🇳 Hindi</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button onClick={handleSaveOnboarding} className="btn-primary">
                Save Changes
              </button>
              <button onClick={() => setEditingOnboarding(false)} className="btn-ghost">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 bg-dark-800 rounded-xl">
              <div className="flex items-center gap-2 text-dark-400 mb-1">
                <HiAcademicCap className="w-4 h-4" />
                <span className="text-sm">Target Role</span>
              </div>
              <p className="text-white font-medium">
                {user?.preferences?.targetRole?.name || 'Not set'}
              </p>
            </div>
            <div className="p-4 bg-dark-800 rounded-xl">
              <div className="flex items-center gap-2 text-dark-400 mb-1">
                <HiTrendingUp className="w-4 h-4" />
                <span className="text-sm">Skill Level</span>
              </div>
              <p className="text-white font-medium capitalize">
                {user?.preferences?.skillLevel === 'beginner' && '🌱 Beginner'}
                {user?.preferences?.skillLevel === 'intermediate' && '🌿 Intermediate'}
                {user?.preferences?.skillLevel === 'advanced' && '🌳 Advanced'}
                {!user?.preferences?.skillLevel && 'Not set'}
              </p>
            </div>
            <div className="p-4 bg-dark-800 rounded-xl">
              <div className="flex items-center gap-2 text-dark-400 mb-1">
                <HiClock className="w-4 h-4" />
                <span className="text-sm">Daily Study Time</span>
              </div>
              <p className="text-white font-medium">
                {user?.preferences?.dailyStudyTime 
                  ? `${user.preferences.dailyStudyTime} hour${user.preferences.dailyStudyTime > 1 ? 's' : ''}`
                  : 'Not set'}
              </p>
            </div>
            <div className="p-4 bg-dark-800 rounded-xl">
              <div className="flex items-center gap-2 text-dark-400 mb-1">
                <HiUser className="w-4 h-4" />
                <span className="text-sm">Preferred Language</span>
              </div>
              <p className="text-white font-medium capitalize">
                {user?.preferences?.preferredLanguage === 'english' && '🇺🇸 English'}
                {user?.preferences?.preferredLanguage === 'tamil' && '🇮🇳 Tamil'}
                {user?.preferences?.preferredLanguage === 'hindi' && '🇮🇳 Hindi'}
                {!user?.preferences?.preferredLanguage && 'Not set'}
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Enrolled Roadmaps */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4">Active Roadmaps</h2>
        {user?.enrolledRoadmaps?.length > 0 ? (
          <div className="space-y-3">
            {user.enrolledRoadmaps.map((enrollment) => (
              <div
                key={enrollment.roadmap?._id || enrollment._id}
                className="flex items-center gap-4 p-3 bg-dark-800 rounded-xl"
              >
                <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                  <HiAcademicCap className="w-5 h-5 text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-white truncate">
                    {enrollment.roadmap?.title || 'Roadmap'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 progress h-1.5">
                      <div
                        className="progress-bar"
                        style={{ width: `${enrollment.progress || 0}%` }}
                      />
                    </div>
                    <span className="text-dark-400 text-sm">
                      {enrollment.progress || 0}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-dark-400 text-center py-4">
            No active roadmaps. Explore and enroll in one!
          </p>
        )}
      </motion.div>

      {/* Career Profiles */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4">Career Profiles</h2>
        <div className="space-y-4">
          {/* LeetCode Username */}
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-2">
              LeetCode Username
              <span className="text-red-400 ml-1">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={careerData.leetcodeUsername}
                  onChange={(e) => handleLeetCodeUsernameChange(e.target.value)}
                  className="input w-full pr-10"
                  placeholder="e.g., johndoe"
                />
                {verification.leetcode.status === 'verifying' && (
                  <HiRefresh className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-400 animate-spin" />
                )}
                {verification.leetcode.status === 'valid' && (
                  <HiCheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-accent-400" />
                )}
                {verification.leetcode.status === 'invalid' && (
                  <HiXCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-400" />
                )}
              </div>
              <button
                onClick={verifyLeetCodeUsername}
                disabled={verification.leetcode.status === 'verifying' || !careerData.leetcodeUsername}
                className="px-4 py-2 bg-primary-500/20 text-primary-400 hover:bg-primary-500/30
                         disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors
                         flex items-center gap-2 whitespace-nowrap"
                title="Verify username manually"
              >
                <HiBadgeCheck className="w-4 h-4" />
                Verify
              </button>
            </div>
            {verification.leetcode.status !== 'idle' && (
              <div className={`flex items-center gap-2 mt-2 text-sm ${
                verification.leetcode.status === 'valid' ? 'text-accent-400' :
                verification.leetcode.status === 'invalid' ? 'text-red-400' : 'text-amber-400'
              }`}>
                {verification.leetcode.message}
              </div>
            )}
          </div>

          {/* GitHub Username */}
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-2">
              GitHub Username
              <span className="text-red-400 ml-1">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={careerData.githubUsername}
                  onChange={(e) => handleGitHubUsernameChange(e.target.value)}
                  className="input w-full pr-10"
                  placeholder="e.g., johndoe"
                />
                {verification.github.status === 'verifying' && (
                  <HiRefresh className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-400 animate-spin" />
                )}
                {verification.github.status === 'valid' && (
                  <HiCheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-accent-400" />
                )}
                {verification.github.status === 'invalid' && (
                  <HiXCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-400" />
                )}
              </div>
              <button
                onClick={verifyGitHubUsername}
                disabled={verification.github.status === 'verifying' || !careerData.githubUsername}
                className="px-4 py-2 bg-primary-500/20 text-primary-400 hover:bg-primary-500/30
                         disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors
                         flex items-center gap-2 whitespace-nowrap"
                title="Verify username manually"
              >
                <HiBadgeCheck className="w-4 h-4" />
                Verify
              </button>
            </div>
            {verification.github.status !== 'idle' && (
              <div className={`flex items-center gap-2 mt-2 text-sm ${
                verification.github.status === 'valid' ? 'text-accent-400' :
                verification.github.status === 'invalid' ? 'text-red-400' : 'text-amber-400'
              }`}>
                {verification.github.message}
              </div>
            )}
          </div>

          <div className="pt-2 text-xs text-dark-400">
            <p>* At least one username is required. Usernames will be automatically verified as you type.</p>
          </div>
        </div>

        {/* Resume Upload */}
        <div className="mt-6 pt-6 border-t border-dark-700">
          <label className="block text-sm font-medium text-dark-300 mb-2">Upload Resume (PDF)</label>
          <div className="flex items-center gap-3">
            <label className="flex-1 flex items-center justify-center gap-2 p-3 border-2 border-dashed
                            border-dark-600 rounded-xl cursor-pointer hover:border-primary-500 transition-colors">
              <input
                type="file"
                accept=".pdf"
                onChange={handleResumeUpload}
                disabled={isSavingResume}
                className="hidden"
              />
              <HiUpload className="w-5 h-5 text-dark-400" />
              <span className="text-dark-400 text-sm">
                {isSavingResume ? 'Uploading...' : (resumeFile?.name || 'Choose PDF or drag here')}
              </span>
            </label>
            {resumeUrl && (
              <button
                onClick={handleRemoveResume}
                disabled={isSavingResume}
                className="btn-ghost text-red-400 hover:text-red-300"
              >
                <HiTrash className="w-5 h-5" />
              </button>
            )}
          </div>
          {resumeUrl && (
            <div className="mt-3 p-3 bg-dark-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HiDocumentDownload className="w-5 h-5 text-accent-400" />
                <span className="text-sm text-accent-400">Resume uploaded</span>
              </div>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost text-primary-400 hover:text-primary-300 text-sm"
              >
                <HiEye className="w-4 h-4 mr-1" />
                View
              </a>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-6 gap-2">
          <button
            onClick={handleSaveCareer}
            disabled={isSavingCareer || isSavingResume}
            className="btn-primary"
          >
            {isSavingCareer ? 'Saving...' : 'Save Profiles'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// Stat Card Component
function StatCard({ icon: Icon, value, label, color }) {
  const colors = {
    primary: 'bg-primary-500/20 text-primary-400',
    secondary: 'bg-secondary-500/20 text-secondary-400',
    accent: 'bg-accent-500/20 text-accent-400',
    warning: 'bg-amber-500/20 text-amber-400'
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="card p-4"
    >
      <div className={`w-10 h-10 rounded-xl ${colors[color]} flex items-center justify-center mb-3`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-dark-400 text-sm">{label}</p>
    </motion.div>
  );
}

// Format time helper
function formatTime(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return `${hours}h ${mins}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}
