import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { recruiterApi } from '@/lib/api';
import {
  Building,
  Globe,
  MapPin,
  Users,
  Mail,
  Phone,
  Briefcase,
  Loader2,
  Save,
  Camera
} from 'lucide-react';

interface RecruiterProfile {
  companyName: string;
  companyLogo: string;
  companyWebsite: string;
  companyDescription: string;
  industry: string;
  companySize: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  linkedIn: string;
  position: string;
  department: string;
}

const RecruiterProfile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState<RecruiterProfile>({
    companyName: '',
    companyLogo: '',
    companyWebsite: '',
    companyDescription: '',
    industry: '',
    companySize: '',
    location: '',
    contactEmail: '',
    contactPhone: '',
    linkedIn: '',
    position: '',
    department: ''
  });

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    if (!user?._id) return;
    
    try {
      setIsLoading(true);
      const response = await recruiterApi.getProfile(user._id);
      if (response) {
        setProfile({
          companyName: response.company || '',
          companyLogo: '',
          companyWebsite: response.companyWebsite || '',
          companyDescription: response.companyDescription || '',
          industry: response.industry || '',
          companySize: response.companySize || '',
          location: response.companyLocation || '',
          contactEmail: user.email || '',
          contactPhone: '',
          linkedIn: '',
          position: response.position || '',
          department: response.department || ''
        });
      }
    } catch (error: any) {
      // Set default values for new recruiter
      setProfile(prev => ({
        ...prev,
        contactEmail: user?.email || ''
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    try {
      setIsSaving(true);
      // Map frontend field names to backend field names
      const profileData = {
        company: profile.companyName,
        companyDescription: profile.companyDescription,
        companyWebsite: profile.companyWebsite,
        companyLocation: profile.location,
        companySize: profile.companySize,
        industry: profile.industry,
        position: profile.position,
        department: profile.department,
        linkedinUrl: profile.linkedIn,
        phone: profile.contactPhone,
      };
      await recruiterApi.updateProfile(user._id, profileData);
      toast({
        title: 'Profile Updated',
        description: 'Your company profile has been saved successfully.'
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: keyof RecruiterProfile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Company Profile</h1>
          <p className="text-muted-foreground">Manage your company information and branding</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Company Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="w-5 h-5" />
                Company Information
              </CardTitle>
              <CardDescription>
                Basic information about your company
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Logo Upload Placeholder */}
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-xl bg-secondary flex items-center justify-center border-2 border-dashed border-border">
                  {profile.companyLogo ? (
                    <img
                      src={profile.companyLogo}
                      alt="Company Logo"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <Building className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <Label htmlFor="logo">Company Logo URL</Label>
                  <Input
                    id="logo"
                    value={profile.companyLogo}
                    onChange={(e) => handleInputChange('companyLogo', e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name *</Label>
                  <Input
                    id="companyName"
                    value={profile.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    placeholder="Your company name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    value={profile.industry}
                    onChange={(e) => handleInputChange('industry', e.target.value)}
                    placeholder="e.g., Technology, Healthcare"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Company Description</Label>
                <Textarea
                  id="description"
                  value={profile.companyDescription}
                  onChange={(e) => handleInputChange('companyDescription', e.target.value)}
                  placeholder="Tell candidates about your company culture, mission, and values..."
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companySize" className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Company Size
                  </Label>
                  <Input
                    id="companySize"
                    value={profile.companySize}
                    onChange={(e) => handleInputChange('companySize', e.target.value)}
                    placeholder="e.g., 50-200 employees"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Headquarters Location
                  </Label>
                  <Input
                    id="location"
                    value={profile.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    placeholder="e.g., San Francisco, CA"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website" className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  Company Website
                </Label>
                <Input
                  id="website"
                  type="url"
                  value={profile.companyWebsite}
                  onChange={(e) => handleInputChange('companyWebsite', e.target.value)}
                  placeholder="https://yourcompany.com"
                />
              </div>
            </CardContent>
          </Card>

          {/* Contact Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Contact Information
              </CardTitle>
              <CardDescription>
                How candidates can reach you
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={profile.contactEmail}
                    onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                    placeholder="hr@company.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Contact Phone</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={profile.contactPhone}
                    onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="linkedIn">LinkedIn Company Page</Label>
                <Input
                  id="linkedIn"
                  value={profile.linkedIn}
                  onChange={(e) => handleInputChange('linkedIn', e.target.value)}
                  placeholder="https://linkedin.com/company/yourcompany"
                />
              </div>
            </CardContent>
          </Card>

          {/* Recruiter Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="w-5 h-5" />
                Your Role
              </CardTitle>
              <CardDescription>
                Information about your position in the company
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="position">Position/Title</Label>
                  <Input
                    id="position"
                    value={profile.position}
                    onChange={(e) => handleInputChange('position', e.target.value)}
                    placeholder="e.g., HR Manager, Talent Acquisition"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={profile.department}
                    onChange={(e) => handleInputChange('department', e.target.value)}
                    placeholder="e.g., Human Resources"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving} size="lg">
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Profile
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
};

export default RecruiterProfile;
