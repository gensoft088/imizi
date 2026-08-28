import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { updateProfile, updateFamily, getFamilyMembers, updateFamilyMemberRole, removeFamilyMember, uploadImage } from '@/lib/api';
import type { FamilyMemberAuth } from '@/types/types';
import { User, Shield, Upload, Save, LogOut, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { user, profile, family, familyRole, refreshProfile, refreshFamily, signOut } = useAuth();
  const [members, setMembers] = useState<FamilyMemberAuth[]>([]);
  const [profileForm, setProfileForm] = useState({ full_name: '', bio: '' });
  const [passwordForm, setPasswordForm] = useState({ password: '', confirm: '' });
  const [familyForm, setFamilyForm] = useState({ name: '', description: '', location: '' });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [familyPhotoFile, setFamilyPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const isAdmin = familyRole === 'admin';

  useEffect(() => {
    if (profile) {
      setProfileForm({ full_name: profile.full_name || '', bio: (profile as any).bio || '' });
      if (profile.avatar_url) setPhotoPreview(profile.avatar_url);
    }
  }, [profile]);

  useEffect(() => {
    if (family) {
      setFamilyForm({ name: family.name, description: family.description || '', location: family.location || '' });
    }
  }, [family]);

  useEffect(() => {
    if (family?.id && isAdmin) {
      getFamilyMembers(family.id).then(setMembers);
    }
  }, [family?.id, isAdmin]);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    let avatar_url: string | undefined;
    if (photoFile) {
      const url = await uploadImage('avatars', `${user.id}/avatar`, photoFile);
      if (url) avatar_url = url;
    }
    const ok = await updateProfile(user.id, { full_name: profileForm.full_name, ...(avatar_url ? { avatar_url } : {}) });
    if (ok) { await refreshProfile(); toast.success('Profile updated successfully!'); }
    else toast.error('Failed to update profile.');
    setSaving(false);
  };

  const saveFamily = async () => {
    if (!family) return;
    setSaving(true);
    let photo_url: string | undefined;
    if (familyPhotoFile && user) {
      const url = await uploadImage('family-photos', `${user.id}/family-cover`, familyPhotoFile);
      if (url) photo_url = url;
    }
    const ok = await updateFamily(family.id, {
      name: familyForm.name, description: familyForm.description,
      location: familyForm.location, ...(photo_url ? { photo_url } : {}),
    });
    if (ok) { await refreshFamily(); toast.success('Family settings saved!'); }
    else toast.error('Failed to update family settings.');
    setSaving(false);
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    if (!family) return;
    const ok = await updateFamilyMemberRole(family.id, memberId, newRole as 'admin' | 'member');
    if (ok) {
      setMembers(prev => prev.map(m => m.user_id === memberId ? { ...m, role: newRole as 'admin' | 'member' } : m));
      toast.success('Member role updated.');
    } else toast.error('Failed to update role.');
  };

  const handleRemoveMember = async (memberId: string, name: string) => {
    if (!family) return;
    const ok = await removeFamilyMember(family.id, memberId);
    if (ok) {
      setMembers(prev => prev.filter(m => m.user_id !== memberId));
      toast.success(`${name} has been removed from the family.`);
    } else toast.error('Failed to remove member.');
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-8">
        <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Settings</h1>

        {/* Profile */}
        <Card className="card-heritage">
          <CardHeader className="flex flex-row items-center gap-3 pb-3">
            <User className="w-5 h-5 text-primary" />
            <CardTitle className="text-base font-heading">Profile Settings</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-4">
            <div className="flex items-center gap-5">
              <div className="relative">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={photoPreview || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xl">
                    {profileForm.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <label className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center cursor-pointer hover:bg-primary/90">
                  <Upload className="w-3 h-3 text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={e => {
                    const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); }
                  }} />
                </label>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{profile?.full_name || 'Your name'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
                <Badge variant={isAdmin ? 'default' : 'secondary'} className="text-xs mt-1 capitalize">{familyRole || 'member'}</Badge>
              </div>
            </div>
            <div><Label>Full Name</Label><Input value={profileForm.full_name} onChange={e => setProfileForm(p => ({ ...p, full_name: e.target.value }))} className="mt-1.5 px-4 h-10" /></div>
            <Button onClick={saveProfile} disabled={saving} className="gap-2">
              <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </CardContent>
        </Card>

        {/* Family settings (admin only) */}
        {isAdmin && family && (
          <Card className="card-heritage">
            <CardHeader className="flex flex-row items-center gap-3 pb-3">
              <Shield className="w-5 h-5 text-primary" />
              <CardTitle className="text-base font-heading">Family Settings</CardTitle>
              <Badge variant="secondary" className="text-xs ml-auto">Admin Only</Badge>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div><Label>Family Name</Label><Input value={familyForm.name} onChange={e => setFamilyForm(p => ({ ...p, name: e.target.value }))} className="mt-1.5 px-4 h-10" /></div>
              <div><Label>Description</Label><Textarea value={familyForm.description} onChange={e => setFamilyForm(p => ({ ...p, description: e.target.value }))} rows={3} className="mt-1.5 px-4 py-2.5 resize-none" /></div>
              <div><Label>Location</Label><Input value={familyForm.location} onChange={e => setFamilyForm(p => ({ ...p, location: e.target.value }))} placeholder="City, Country" className="mt-1.5 px-4 h-10" /></div>
              <div>
                <Label>New Cover Photo</Label>
                <label className="mt-1.5 flex items-center gap-3 p-3 rounded-lg border border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                  <Upload className="w-5 h-5 text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground">{familyPhotoFile ? familyPhotoFile.name : 'Click to select image'}</span>
                  <input type="file" className="hidden" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) setFamilyPhotoFile(f); }} />
                </label>
              </div>
              <Button onClick={saveFamily} disabled={saving} className="gap-2">
                <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Family Settings'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Member management (admin only) */}
        {isAdmin && members.length > 0 && (
          <Card className="card-heritage">
            <CardHeader className="flex flex-row items-center gap-3 pb-3">
              <Shield className="w-5 h-5 text-primary" />
              <CardTitle className="text-base font-heading">Manage Members</CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-3">
              {members.map(m => {
                const name = (m.profiles as any)?.full_name || (m.profiles as any)?.email || 'Unknown';
                const email = (m.profiles as any)?.email || '';
                const isSelf = m.user_id === user?.id;
                return (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
                    <Avatar className="w-9 h-9 shrink-0">
                      <AvatarImage src={(m.profiles as any)?.avatar_url} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">{name?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{name}</div>
                      <div className="text-xs text-muted-foreground truncate">{email}</div>
                    </div>
                    {!isSelf ? (
                      <>
                        <Select value={m.role} onValueChange={v => handleRoleChange(m.user_id, v)}>
                          <SelectTrigger className="w-28 h-8 text-xs shrink-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                          </SelectContent>
                        </Select>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
                              <AlertDialogDescription>They will lose access to the family space.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleRemoveMember(m.user_id, name)}>Remove</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    ) : (
                      <Badge variant="default" className="text-xs shrink-0">You</Badge>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Sign out */}
        <Card className="card-heritage">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Sign Out</p>
                <p className="text-xs text-muted-foreground">You will be returned to the login screen.</p>
              </div>
              <Button variant="outline" onClick={() => signOut()} className="gap-2 shrink-0 text-destructive border-destructive/30 hover:bg-destructive/10">
                <LogOut className="w-4 h-4" />Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
