import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { onboardingApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Checkbox } from '../components/ui/checkbox';
import { Badge } from '../components/ui/badge';

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Step 1: Career Goals
  const [targetRole, setTargetRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [targetTimeline, setTargetTimeline] = useState<'3months' | '6months' | '1year'>('6months');
  const [targetDate, setTargetDate] = useState('');

  // Step 2: Current Skills
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [recommendedSkills, setRecommendedSkills] = useState<{
    essential: string[];
    recommended: string[];
    bonus: string[];
  } | null>(null);

  // Step 3: Learning Availability
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [availableDays, setAvailableDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [preferredTime, setPreferredTime] = useState<'morning' | 'afternoon' | 'evening' | 'night'>('evening');

  // Step 4: Learning Preferences
  const [learningStyle, setLearningStyle] = useState<'video' | 'reading' | 'projects' | 'mixed'>('mixed');
  const [focusArea, setFocusArea] = useState<'interview' | 'projects' | 'learning' | 'all'>('all');
  const [difficultyProgression, setDifficultyProgression] = useState<'gradual' | 'balanced' | 'challenging'>('balanced');
  const [enableDailyReminder, setEnableDailyReminder] = useState(true);
  const [reminderTime, setReminderTime] = useState('18:45');
  const [enableWeeklyReport, setEnableWeeklyReport] = useState(true);

  // Step 5: Additional Goals
  const [goalSkills, setGoalSkills] = useState<string[]>([]);
  const [personalSkills, setPersonalSkills] = useState<string[]>([]);

  useEffect(() => {
    // Check if already completed
    if (user?.onboarding?.completed) {
      navigate('/overview');
    }
  }, [user, navigate]);

  // Fetch recommended skills when target role changes
  useEffect(() => {
    if (targetRole && currentStep === 1) {
      fetchRecommendedSkills();
    }
  }, [targetRole, currentStep]);

  const fetchRecommendedSkills = async () => {
    try {
      const skills = await onboardingApi.getRecommendedSkills(targetRole);
      setRecommendedSkills(skills);
    } catch (error) {
      console.error('Error fetching recommended skills:', error);
    }
  };

  const handleStep1Submit = async () => {
    setLoading(true);
    try {
      await onboardingApi.saveStep1({
        targetRole,
        experienceLevel,
        targetTimeline,
        targetDate: targetDate || undefined
      });
      setCurrentStep(1);
    } catch (error: any) {
      alert(error.message || 'Failed to save step 1');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async () => {
    setLoading(true);
    try {
      await onboardingApi.saveStep2({
        skills: selectedSkills
      });
      setCurrentStep(2);
    } catch (error: any) {
      alert(error.message || 'Failed to save step 2');
    } finally {
      setLoading(false);
    }
  };

  const handleStep3Submit = async () => {
    setLoading(true);
    try {
      await onboardingApi.saveStep3({
        hoursPerDay,
        availableDays,
        preferredTime
      });
      setCurrentStep(3);
    } catch (error: any) {
      alert(error.message || 'Failed to save step 3');
    } finally {
      setLoading(false);
    }
  };

  const handleStep4Submit = async () => {
    setLoading(true);
    try {
      await onboardingApi.saveStep4({
        learningStyle,
        focusArea,
        difficultyProgression,
        emailPreferences: {
          dailyReminder: enableDailyReminder,
          reminderTime,
          weeklyReport: enableWeeklyReport,
          milestoneEmails: true,
          decayWarnings: true,
          motivationalEmails: true
        }
      });
      setCurrentStep(4);
    } catch (error: any) {
      alert(error.message || 'Failed to save step 4');
    } finally {
      setLoading(false);
    }
  };

  const handleStep5Submit = async () => {
    setLoading(true);
    try {
      const response = await onboardingApi.saveStep5({
        goalSkills,
        personalSkills
      });
      await refreshUser();
      
      // Navigate to roadmap to show their personalized plan
      if (response.roadmapGenerated) {
        navigate('/roadmap', { 
          state: { 
            message: `🎉 Your ${response.roadmapWeeks}-week personalized roadmap is ready!`,
            fromOnboarding: true 
          }
        });
      } else {
        navigate('/');
      }
    } catch (error: any) {
      alert(error.message || 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  const addSkill = (skill: string) => {
    if (!selectedSkills.includes(skill)) {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const removeSkill = (skill: string) => {
    setSelectedSkills(selectedSkills.filter(s => s !== skill));
  };

  const addCustomSkill = () => {
    if (customSkill.trim() && !selectedSkills.includes(customSkill.trim())) {
      setSelectedSkills([...selectedSkills, customSkill.trim()]);
      setCustomSkill('');
    }
  };

  const toggleDay = (day: string) => {
    if (availableDays.includes(day)) {
      setAvailableDays(availableDays.filter(d => d !== day));
    } else {
      setAvailableDays([...availableDays, day]);
    }
  };

  const moveSkillToGoal = (skill: string) => {
    if (!goalSkills.includes(skill)) {
      setGoalSkills([...goalSkills, skill]);
      setPersonalSkills(personalSkills.filter(s => s !== skill));
    }
  };

  const moveSkillToPersonal = (skill: string) => {
    if (!personalSkills.includes(skill)) {
      setPersonalSkills([...personalSkills, skill]);
      setGoalSkills(goalSkills.filter(s => s !== skill));
    }
  };

  const renderProgressBar = () => (
    <div className="mb-8">
      <div className="flex justify-between mb-2">
        {['Career Goals', 'Skills', 'Availability', 'Preferences', 'Finalize'].map((label, index) => (
          <div
            key={index}
            className={`flex-1 text-center ${
              index <= currentStep ? 'text-purple-600 font-semibold' : 'text-gray-400'
            }`}
          >
            <div
              className={`w-8 h-8 mx-auto mb-1 rounded-full flex items-center justify-center ${
                index <= currentStep ? 'bg-purple-600 text-white' : 'bg-gray-200'
              }`}
            >
              {index + 1}
            </div>
            <div className="text-xs hidden md:block">{label}</div>
          </div>
        ))}
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-purple-600 transition-all duration-300"
          style={{ width: `${(currentStep / 4) * 100}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
            Welcome to SkillTwin!
          </h1>
          <p className="text-gray-600">Let's personalize your learning journey in 5 simple steps</p>
        </div>

        {renderProgressBar()}

        {/* Step 1: Career Goals */}
        {currentStep === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>🎯 What are your career goals?</CardTitle>
              <CardDescription>Tell us about your dream job and when you want to achieve it</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Target Role</Label>
                <Input
                  placeholder="e.g., Frontend Developer, Data Scientist"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>

              <div>
                <Label>Experience Level</Label>
                <Select value={experienceLevel} onValueChange={(v: any) => setExperienceLevel(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner (0-1 years)</SelectItem>
                    <SelectItem value="intermediate">Intermediate (1-3 years)</SelectItem>
                    <SelectItem value="advanced">Advanced (3+ years)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Target Timeline</Label>
                <Select value={targetTimeline} onValueChange={(v: any) => setTargetTimeline(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3months">3 Months</SelectItem>
                    <SelectItem value="6months">6 Months</SelectItem>
                    <SelectItem value="1year">1 Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Target Date (Optional)</Label>
                <Input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>

              <Button
                onClick={handleStep1Submit}
                disabled={!targetRole || loading}
                className="w-full"
              >
                {loading ? 'Saving...' : 'Continue'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Current Skills */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>⚡ What skills do you have?</CardTitle>
              <CardDescription>Select your current skills or upload your resume</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recommendedSkills && (
                <div className="space-y-3">
                  <div>
                    <div className="font-semibold mb-2 flex items-center gap-2">
                      <span className="text-red-500">⭐</span> Essential for {targetRole}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recommendedSkills.essential.map((skill) => (
                        <Badge
                          key={skill}
                          variant={selectedSkills.includes(skill) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() =>
                            selectedSkills.includes(skill) ? removeSkill(skill) : addSkill(skill)
                          }
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold mb-2 flex items-center gap-2">
                      <span className="text-blue-500">💡</span> Recommended
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recommendedSkills.recommended.map((skill) => (
                        <Badge
                          key={skill}
                          variant={selectedSkills.includes(skill) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() =>
                            selectedSkills.includes(skill) ? removeSkill(skill) : addSkill(skill)
                          }
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold mb-2 flex items-center gap-2">
                      <span className="text-purple-500">✨</span> Bonus Skills
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recommendedSkills.bonus.map((skill) => (
                        <Badge
                          key={skill}
                          variant={selectedSkills.includes(skill) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() =>
                            selectedSkills.includes(skill) ? removeSkill(skill) : addSkill(skill)
                          }
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  placeholder="Add custom skill"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addCustomSkill()}
                />
                <Button onClick={addCustomSkill} variant="outline">
                  Add
                </Button>
              </div>

              {selectedSkills.length > 0 && (
                <div>
                  <div className="font-semibold mb-2">Your Skills ({selectedSkills.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((skill) => (
                      <Badge key={skill} className="cursor-pointer" onClick={() => removeSkill(skill)}>
                        {skill} ✕
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setCurrentStep(0)}>
                  Back
                </Button>
                <Button onClick={handleStep2Submit} disabled={loading} className="flex-1">
                  {loading ? 'Saving...' : 'Continue'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Learning Availability */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>⏰ When can you learn?</CardTitle>
              <CardDescription>Help us create a realistic schedule for you</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Hours per Day</Label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0.5"
                    max="8"
                    step="0.5"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(parseFloat(e.target.value))}
                    className="flex-1"
                  />
                  <span className="font-semibold w-16 text-right">{hoursPerDay}h</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Goal Track: {(hoursPerDay * 0.7).toFixed(1)}h | Personal: {(hoursPerDay * 0.3).toFixed(1)}h
                </p>
              </div>

              <div>
                <Label>Available Days</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                    <Badge
                      key={day}
                      variant={availableDays.includes(day) ? 'default' : 'outline'}
                      className="cursor-pointer px-4 py-2"
                      onClick={() => toggleDay(day)}
                    >
                      {day}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label>Preferred Time</Label>
                <Select value={preferredTime} onValueChange={(v: any) => setPreferredTime(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morning (6 AM - 12 PM)</SelectItem>
                    <SelectItem value="afternoon">Afternoon (12 PM - 6 PM)</SelectItem>
                    <SelectItem value="evening">Evening (6 PM - 10 PM)</SelectItem>
                    <SelectItem value="night">Night (10 PM - 2 AM)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setCurrentStep(1)}>
                  Back
                </Button>
                <Button onClick={handleStep3Submit} disabled={loading || availableDays.length === 0} className="flex-1">
                  {loading ? 'Saving...' : 'Continue'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Learning Preferences */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>🎨 How do you prefer to learn?</CardTitle>
              <CardDescription>Customize your learning experience</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Learning Style</Label>
                <Select value={learningStyle} onValueChange={(v: any) => setLearningStyle(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video Tutorials</SelectItem>
                    <SelectItem value="reading">Reading Documentation</SelectItem>
                    <SelectItem value="projects">Hands-on Projects</SelectItem>
                    <SelectItem value="mixed">Mixed Approach</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Primary Focus</Label>
                <Select value={focusArea} onValueChange={(v: any) => setFocusArea(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interview">Interview Preparation</SelectItem>
                    <SelectItem value="projects">Building Projects</SelectItem>
                    <SelectItem value="learning">Learning New Skills</SelectItem>
                    <SelectItem value="all">All of the Above</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Difficulty Progression</Label>
                <Select value={difficultyProgression} onValueChange={(v: any) => setDifficultyProgression(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gradual">Gradual (Easy start)</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="challenging">Challenging (Fast pace)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="border-t pt-4 space-y-3">
                <h3 className="font-semibold">Email Notifications</h3>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Daily Reminders</div>
                    <div className="text-sm text-gray-500">Get notified about your daily plan</div>
                  </div>
                  <Checkbox
                    checked={enableDailyReminder}
                    onCheckedChange={(checked) => setEnableDailyReminder(checked as boolean)}
                  />
                </div>

                {enableDailyReminder && (
                  <div>
                    <Label>Reminder Time</Label>
                    <Input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Weekly Reports</div>
                    <div className="text-sm text-gray-500">Summary of your progress every Sunday</div>
                  </div>
                  <Checkbox
                    checked={enableWeeklyReport}
                    onCheckedChange={(checked) => setEnableWeeklyReport(checked as boolean)}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setCurrentStep(2)}>
                  Back
                </Button>
                <Button onClick={handleStep4Submit} disabled={loading} className="flex-1">
                  {loading ? 'Saving...' : 'Continue'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Organize Skills into Tracks */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>🎯 Organize Your Learning Tracks</CardTitle>
              <CardDescription>
                Split your skills into Goal Track (70% - career focused) and Personal Track (30% - exploration)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="font-semibold text-purple-600">🎯 Goal Track (70% of time)</div>
                <p className="text-sm text-gray-500">Skills directly needed for "{targetRole}"</p>
                <div className="border rounded-lg p-3 min-h-[100px] bg-purple-50">
                  {goalSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {goalSkills.map((skill) => (
                        <Badge key={skill} className="cursor-pointer" onClick={() => moveSkillToPersonal(skill)}>
                          {skill} ↓
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-center py-4">Drag skills here or click from below</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-blue-600">🌟 Personal Track (30% of time)</div>
                <p className="text-sm text-gray-500">Skills you want to explore</p>
                <div className="border rounded-lg p-3 min-h-[100px] bg-blue-50">
                  {personalSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {personalSkills.map((skill) => (
                        <Badge key={skill} variant="secondary" className="cursor-pointer" onClick={() => moveSkillToGoal(skill)}>
                          {skill} ↑
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-center py-4">Drag skills here or click from below</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold">Available Skills</div>
                <div className="flex flex-wrap gap-2">
                  {selectedSkills
                    .filter((s) => !goalSkills.includes(s) && !personalSkills.includes(s))
                    .map((skill) => (
                      <div key={skill} className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => moveSkillToGoal(skill)}>
                          {skill} → Goal
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => moveSkillToPersonal(skill)}>
                          {skill} → Personal
                        </Button>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setCurrentStep(3)}>
                  Back
                </Button>
                <Button
                  onClick={handleStep5Submit}
                  disabled={loading || goalSkills.length === 0}
                  className="flex-1"
                >
                  {loading ? 'Completing...' : 'Complete Onboarding 🎉'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
