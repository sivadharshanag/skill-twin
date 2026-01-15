import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/context/AuthContext";
import { useTheme, ThemeMode } from "@/context/ThemeContext";
import { useToast } from "@/hooks/use-toast";
import { userApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Palette,
  Bell,
  Shield,
  User,
  Mail,
  Clock,
  Target,
  Sparkles,
  Moon,
  Sun,
  Zap,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Trash2,
  Download,
  LogOut,
  Key,
  Smartphone,
  Globe,
  Languages,
  Calendar,
  BellRing,
  BellOff,
  CheckCircle,
  AlertCircle,
  Settings as SettingsIcon,
  Monitor,
} from "lucide-react";

const Settings = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const { toast } = useToast();

  // Notification Settings
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    dailyReminders: true,
    weeklyReports: true,
    skillDecayAlerts: true,
    motivationalMessages: true,
    interviewReminders: true,
    practiceReminders: true,
    achievementAlerts: true,
    browserNotifications: false,
    soundEnabled: true,
  });

  // Privacy Settings
  const [privacy, setPrivacy] = useState({
    profileVisible: true,
    showSkillsPublicly: true,
    showProgressPublicly: false,
    allowRecruitersToContact: true,
    shareAnonymousData: true,
  });

  // Learning Preferences
  const [learning, setLearning] = useState({
    dailyGoalMinutes: 60,
    preferredPracticeTime: 'morning',
    difficultyPreference: 'adaptive',
    focusMode: false,
    autoStartTimer: true,
    showHints: true,
  });

  // Account Settings
  const [account, setAccount] = useState({
    language: 'en',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    dateFormat: 'MM/DD/YYYY',
  });

  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedNotifications = localStorage.getItem('skilltwin-notifications');
    const savedPrivacy = localStorage.getItem('skilltwin-privacy');
    const savedLearning = localStorage.getItem('skilltwin-learning');
    const savedAccount = localStorage.getItem('skilltwin-account');

    if (savedNotifications) setNotifications(JSON.parse(savedNotifications));
    if (savedPrivacy) setPrivacy(JSON.parse(savedPrivacy));
    if (savedLearning) setLearning(JSON.parse(savedLearning));
    if (savedAccount) setAccount(JSON.parse(savedAccount));
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('skilltwin-notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('skilltwin-privacy', JSON.stringify(privacy));
  }, [privacy]);

  useEffect(() => {
    localStorage.setItem('skilltwin-learning', JSON.stringify(learning));
  }, [learning]);

  useEffect(() => {
    localStorage.setItem('skilltwin-account', JSON.stringify(account));
  }, [account]);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      // Here you would save to backend
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API call
      toast({
        title: "Settings saved",
        description: "Your preferences have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    try {
      // Compile user data
      const exportData = {
        user: {
          name: user?.name,
          email: user?.email,
          role: user?.role,
        },
        settings: {
          theme,
          notifications,
          privacy,
          learning,
          account,
        },
        exportDate: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skilltwin-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Data exported",
        description: "Your data has been downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export data.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async () => {
    // This would call the backend to delete the account
    toast({
      title: "Account deletion requested",
      description: "Please contact support to complete account deletion.",
    });
    setShowDeleteConfirm(false);
  };

  const requestBrowserNotifications = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotifications(prev => ({ ...prev, browserNotifications: true }));
        toast({
          title: "Notifications enabled",
          description: "You'll now receive browser notifications.",
        });
      } else {
        toast({
          title: "Notifications blocked",
          description: "Please enable notifications in your browser settings.",
          variant: "destructive",
        });
      }
    }
  };

  const ThemePreview = ({ themeId, name, description, isActive }: { 
    themeId: ThemeMode; 
    name: string; 
    description: string;
    isActive: boolean;
  }) => {
    const getPreviewColors = (id: ThemeMode) => {
      switch (id) {
        case 'neon':
          return { bg: 'bg-[#0f172a]', accent: 'bg-blue-500', text: 'text-blue-400' };
        case 'dark':
          return { bg: 'bg-[#121212]', accent: 'bg-slate-500', text: 'text-slate-400' };
        case 'light':
          return { bg: 'bg-white', accent: 'bg-blue-500', text: 'text-blue-600' };
      }
    };
    
    const colors = getPreviewColors(themeId);

    return (
      <button
        onClick={() => setTheme(themeId)}
        className={cn(
          "relative p-4 rounded-xl border-2 transition-all duration-200 text-left w-full",
          isActive 
            ? "border-primary ring-2 ring-primary/20" 
            : "border-border hover:border-primary/50"
        )}
      >
        {isActive && (
          <div className="absolute -top-2 -right-2">
            <CheckCircle className="w-5 h-5 text-primary fill-background" />
          </div>
        )}
        
        {/* Preview Box */}
        <div className={cn("w-full h-24 rounded-lg mb-3 overflow-hidden", colors.bg)}>
          <div className="p-2 space-y-1.5">
            <div className={cn("w-full h-3 rounded", colors.accent, "opacity-80")} />
            <div className={cn("w-3/4 h-2 rounded bg-current opacity-30", colors.text)} />
            <div className={cn("w-1/2 h-2 rounded bg-current opacity-20", colors.text)} />
          </div>
        </div>
        
        <div className="flex items-center gap-2 mb-1">
          {themeId === 'neon' && <Zap className="w-4 h-4 text-blue-500" />}
          {themeId === 'dark' && <Moon className="w-4 h-4 text-slate-400" />}
          {themeId === 'light' && <Sun className="w-4 h-4 text-amber-500" />}
          <span className="font-medium">{name}</span>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </button>
    );
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Customize your SkillTwin experience
          </p>
        </div>

        <Tabs defaultValue="appearance" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">Appearance</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="learning" className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              <span className="hidden sm:inline">Learning</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Privacy</span>
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Account</span>
            </TabsTrigger>
          </TabsList>

          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-primary" />
                  Theme
                </CardTitle>
                <CardDescription>
                  Choose your preferred color scheme
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {themes.map((t) => (
                    <ThemePreview
                      key={t.id}
                      themeId={t.id}
                      name={t.name}
                      description={t.description}
                      isActive={theme === t.id}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-primary" />
                  Display Options
                </CardTitle>
                <CardDescription>
                  Customize how content is displayed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Compact Mode</Label>
                    <p className="text-sm text-muted-foreground">
                      Show more content with less spacing
                    </p>
                  </div>
                  <Switch />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Show Animations</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable smooth transitions and effects
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-primary" />
                  Email Notifications
                </CardTitle>
                <CardDescription>
                  Control which emails you receive
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Daily Reminders</Label>
                    <p className="text-sm text-muted-foreground">
                      Get your personalized daily learning plan
                    </p>
                  </div>
                  <Switch
                    checked={notifications.dailyReminders}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, dailyReminders: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Weekly Progress Reports</Label>
                    <p className="text-sm text-muted-foreground">
                      Summary of your learning progress
                    </p>
                  </div>
                  <Switch
                    checked={notifications.weeklyReports}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, weeklyReports: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Skill Decay Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Warnings when skills need refreshing
                    </p>
                  </div>
                  <Switch
                    checked={notifications.skillDecayAlerts}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, skillDecayAlerts: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Motivational Messages</Label>
                    <p className="text-sm text-muted-foreground">
                      Encouraging messages to keep you motivated
                    </p>
                  </div>
                  <Switch
                    checked={notifications.motivationalMessages}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, motivationalMessages: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Interview Reminders</Label>
                    <p className="text-sm text-muted-foreground">
                      Reminders before scheduled interviews
                    </p>
                  </div>
                  <Switch
                    checked={notifications.interviewReminders}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, interviewReminders: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="w-5 h-5 text-primary" />
                  Browser Notifications
                </CardTitle>
                <CardDescription>
                  Get notified in your browser
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Enable Browser Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive push notifications in your browser
                    </p>
                  </div>
                  {notifications.browserNotifications ? (
                    <Switch
                      checked={true}
                      onCheckedChange={(checked) => 
                        setNotifications(prev => ({ ...prev, browserNotifications: checked }))
                      }
                    />
                  ) : (
                    <Button variant="outline" size="sm" onClick={requestBrowserNotifications}>
                      Enable
                    </Button>
                  )}
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Sound Effects</Label>
                    <p className="text-sm text-muted-foreground">
                      Play sounds for notifications
                    </p>
                  </div>
                  <Switch
                    checked={notifications.soundEnabled}
                    onCheckedChange={(checked) => 
                      setNotifications(prev => ({ ...prev, soundEnabled: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Learning Preferences Tab */}
          <TabsContent value="learning" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Daily Goals
                </CardTitle>
                <CardDescription>
                  Set your learning targets
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dailyGoal">Daily Practice Goal (minutes)</Label>
                  <Select
                    value={learning.dailyGoalMinutes.toString()}
                    onValueChange={(value) => 
                      setLearning(prev => ({ ...prev, dailyGoalMinutes: parseInt(value) }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="90">1.5 hours</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label htmlFor="practiceTime">Preferred Practice Time</Label>
                  <Select
                    value={learning.preferredPracticeTime}
                    onValueChange={(value) => 
                      setLearning(prev => ({ ...prev, preferredPracticeTime: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning (6 AM - 12 PM)</SelectItem>
                      <SelectItem value="afternoon">Afternoon (12 PM - 6 PM)</SelectItem>
                      <SelectItem value="evening">Evening (6 PM - 10 PM)</SelectItem>
                      <SelectItem value="night">Night (10 PM - 6 AM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Practice Preferences
                </CardTitle>
                <CardDescription>
                  Customize your practice experience
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Difficulty Preference</Label>
                  <Select
                    value={learning.difficultyPreference}
                    onValueChange={(value) => 
                      setLearning(prev => ({ ...prev, difficultyPreference: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy - I'm building confidence</SelectItem>
                      <SelectItem value="adaptive">Adaptive - Match my skill level</SelectItem>
                      <SelectItem value="challenging">Challenging - Push my limits</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Focus Mode</Label>
                    <p className="text-sm text-muted-foreground">
                      Minimize distractions during practice
                    </p>
                  </div>
                  <Switch
                    checked={learning.focusMode}
                    onCheckedChange={(checked) => 
                      setLearning(prev => ({ ...prev, focusMode: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Auto-start Timer</Label>
                    <p className="text-sm text-muted-foreground">
                      Start timer automatically when practicing
                    </p>
                  </div>
                  <Switch
                    checked={learning.autoStartTimer}
                    onCheckedChange={(checked) => 
                      setLearning(prev => ({ ...prev, autoStartTimer: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Show Hints</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow hints during practice challenges
                    </p>
                  </div>
                  <Switch
                    checked={learning.showHints}
                    onCheckedChange={(checked) => 
                      setLearning(prev => ({ ...prev, showHints: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-primary" />
                  Profile Visibility
                </CardTitle>
                <CardDescription>
                  Control who can see your information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Public Profile</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow others to view your profile
                    </p>
                  </div>
                  <Switch
                    checked={privacy.profileVisible}
                    onCheckedChange={(checked) => 
                      setPrivacy(prev => ({ ...prev, profileVisible: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Show Skills Publicly</Label>
                    <p className="text-sm text-muted-foreground">
                      Display your skills on your public profile
                    </p>
                  </div>
                  <Switch
                    checked={privacy.showSkillsPublicly}
                    onCheckedChange={(checked) => 
                      setPrivacy(prev => ({ ...prev, showSkillsPublicly: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Show Progress Publicly</Label>
                    <p className="text-sm text-muted-foreground">
                      Display learning progress on your profile
                    </p>
                  </div>
                  <Switch
                    checked={privacy.showProgressPublicly}
                    onCheckedChange={(checked) => 
                      setPrivacy(prev => ({ ...prev, showProgressPublicly: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Data & Communication
                </CardTitle>
                <CardDescription>
                  Manage your data preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Allow Recruiters to Contact</Label>
                    <p className="text-sm text-muted-foreground">
                      Let recruiters reach out about opportunities
                    </p>
                  </div>
                  <Switch
                    checked={privacy.allowRecruitersToContact}
                    onCheckedChange={(checked) => 
                      setPrivacy(prev => ({ ...prev, allowRecruitersToContact: checked }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Share Anonymous Usage Data</Label>
                    <p className="text-sm text-muted-foreground">
                      Help us improve by sharing anonymized data
                    </p>
                  </div>
                  <Switch
                    checked={privacy.shareAnonymousData}
                    onCheckedChange={(checked) => 
                      setPrivacy(prev => ({ ...prev, shareAnonymousData: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Account Information
                </CardTitle>
                <CardDescription>
                  Your account details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={user?.name || ''} disabled className="bg-muted" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={user?.email || ''} disabled className="bg-muted" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <div className="flex items-center gap-2 h-10">
                      <Badge variant="secondary" className="capitalize">
                        {user?.role || 'student'}
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Member Since</Label>
                    <div className="flex items-center gap-2 h-10 text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {'createdAt' in (user || {}) ? new Date((user as any).createdAt).toLocaleDateString() : 'N/A'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  Localization
                </CardTitle>
                <CardDescription>
                  Language and regional settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select
                      value={account.language}
                      onValueChange={(value) => 
                        setAccount(prev => ({ ...prev, language: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                        <SelectItem value="hi">Hindi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Date Format</Label>
                    <Select
                      value={account.dateFormat}
                      onValueChange={(value) => 
                        setAccount(prev => ({ ...prev, dateFormat: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                        <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                        <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Timezone</Label>
                  <Input value={account.timezone} disabled className="bg-muted" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-primary" />
                  Security
                </CardTitle>
                <CardDescription>
                  Manage your account security
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Change Password</Label>
                    <p className="text-sm text-muted-foreground">
                      Update your account password
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Change
                  </Button>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Add extra security to your account
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Enable
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-warning/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-warning">
                  <AlertCircle className="w-5 h-5" />
                  Danger Zone
                </CardTitle>
                <CardDescription>
                  Irreversible actions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Export Data</Label>
                    <p className="text-sm text-muted-foreground">
                      Download all your data
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleExportData}>
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Sign Out Everywhere</Label>
                    <p className="text-sm text-muted-foreground">
                      Log out from all devices
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={logout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base text-destructive">Delete Account</Label>
                    <p className="text-sm text-muted-foreground">
                      Permanently delete your account and data
                    </p>
                  </div>
                  {!showDeleteConfirm ? (
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowDeleteConfirm(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={handleDeleteAccount}
                      >
                        Confirm Delete
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button onClick={handleSaveSettings} disabled={saving}>
            {saving ? (
              <>
                <span className="animate-spin mr-2">⟳</span>
                Saving...
              </>
            ) : (
              'Save Settings'
            )}
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default Settings;
