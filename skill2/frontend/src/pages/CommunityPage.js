/**
 * SkillForge AI - Community Page
 * Cohorts and mentor marketplace
 */

import React, { useEffect, useState } from 'react';
import { cohortsAPI, mentorsAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function CommunityPage() {
  const [cohorts, setCohorts] = useState([]);
  const [myCohorts, setMyCohorts] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [mentorApplication, setMentorApplication] = useState(null);
  const [applyForm, setApplyForm] = useState({ bio: '', skills: '', ratePerHour: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [cohortsRes, myCohortsRes, mentorsRes, myAppRes] = await Promise.all([
        cohortsAPI.getAll(),
        cohortsAPI.getMy(),
        mentorsAPI.getAll(),
        mentorsAPI.getMyApplication()
      ]);
      setCohorts(cohortsRes.data.data || []);
      setMyCohorts(myCohortsRes.data.data || []);
      setMentors(mentorsRes.data.data || []);
      setMentorApplication(myAppRes.data.data || null);
    } catch (error) {
      toast.error('Failed to load community data');
    }
  };

  const handleJoin = async (id) => {
    try {
      await cohortsAPI.join(id);
      toast.success('Joined cohort');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to join');
    }
  };

  const handleLeave = async (id) => {
    try {
      await cohortsAPI.leave(id);
      toast.success('Left cohort');
      fetchData();
    } catch (error) {
      toast.error('Failed to leave');
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await mentorsAPI.apply({
        bio: applyForm.bio,
        skills: applyForm.skills.split(',').map(s => s.trim()).filter(Boolean),
        ratePerHour: Number(applyForm.ratePerHour || 0)
      });
      toast.success('Application submitted');
      setApplyForm({ bio: '', skills: '', ratePerHour: 0 });
      fetchData();
    } catch (error) {
      toast.error('Failed to apply');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-white">Community</h1>
        <p className="text-dark-400 mt-1">Join cohorts and connect with mentors.</p>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Cohorts</h2>
        {cohorts.length === 0 ? (
          <p className="text-dark-400">No cohorts available.</p>
        ) : (
          <div className="space-y-3">
            {cohorts.map((cohort) => {
              const joined = myCohorts.find(c => c._id === cohort._id);
              return (
                <div key={cohort._id} className="p-4 bg-dark-800 rounded-xl flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-semibold">{cohort.name}</h3>
                    <p className="text-dark-400 text-sm">{cohort.description}</p>
                  </div>
                  {joined ? (
                    <button onClick={() => handleLeave(cohort._id)} className="btn-secondary btn-sm">Leave</button>
                  ) : (
                    <button onClick={() => handleJoin(cohort._id)} className="btn-primary btn-sm">Join</button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Mentors</h2>
        {mentors.length === 0 ? (
          <p className="text-dark-400">No mentors listed yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {mentors.map((mentor) => (
              <div key={mentor._id} className="p-4 bg-dark-800 rounded-xl">
                <h3 className="text-white font-semibold">{mentor.user?.name || 'Mentor'}</h3>
                <p className="text-dark-400 text-sm">{mentor.bio}</p>
                <p className="text-dark-500 text-xs mt-2">Skills: {(mentor.skills || []).join(', ')}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Become a Mentor</h2>
        {mentorApplication ? (
          <p className="text-dark-400">Application status: {mentorApplication.status}</p>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <textarea
              rows={3}
              className="input"
              placeholder="Short bio"
              value={applyForm.bio}
              onChange={(e) => setApplyForm({ ...applyForm, bio: e.target.value })}
            />
            <input
              className="input"
              placeholder="Skills (comma-separated)"
              value={applyForm.skills}
              onChange={(e) => setApplyForm({ ...applyForm, skills: e.target.value })}
            />
            <input
              type="number"
              className="input"
              placeholder="Rate per hour (optional)"
              value={applyForm.ratePerHour}
              onChange={(e) => setApplyForm({ ...applyForm, ratePerHour: e.target.value })}
            />
            <button type="submit" className="btn-primary">Apply</button>
          </form>
        )}
      </div>
    </div>
  );
}
