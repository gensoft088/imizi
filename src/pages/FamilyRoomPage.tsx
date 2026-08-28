import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getFamilyStats, getActivityLog, getUpcomingDates, getFamilyMembers, createInvitation, getInvitations, updateFamily, uploadImage } from '@/lib/api';
import type { ActivityLog, ImportantDate, FamilyMemberAuth, Invitation } from '@/types/types';
import { Users, TreePine, Baby, Heart, Image, GitBranch, Calendar, MapPin, UserPlus, Edit, Mail, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

export default function FamilyRoomPage() {
  const { family, user, familyRole, refreshFamily } = useAuth();
  const [stats, setStats] = useState({ total_members: 0, generations: 0, children: 0, marriages: 0, photos: 0, branches: 0 });
  const [members, setMembers] = useState<FamilyMemberAuth[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [upcoming, setUpcoming] = useState<ImportantDate[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [editData, setEditData] = useState({ name: '', description: '', location: '' });
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const isAdmin = familyRole === 'admin';

  useEffect(() => {
    if (!family?.id) return;
    setEditData({ name: family.name, description: family.description || '', location: family.location || '' });
    const load = async () => {
      const [s, mems, acts, upDates, invs] = await Promise.all([
        getFamilyStats(family.id),
        getFamilyMembers(family.id),
        getActivityLog(family.id, 8),
        getUpcomingDates(family.id, 60),
        isAdmin ? getInvitations(family.id) : Promise.resolve([]),
      ]);
      setStats(s);
      setMembers(mems);
      setActivity(acts);
      setUpcoming(upDates.slice(0, 5));
      setInvitations(invs);
      setLoading(false);
    };
    load();
  }, [family?.id, isAdmin]);

  const handleEditSave = async () => {
    if (!family || !user) return;
    let photo_url = family.photo_url;
    if (editPhotoFile) {
      const url = await uploadImage('family-photos', `${user.id}/${Date.now()}`, editPhotoFile);
      if (url) photo_url = url;
    }
    const ok = await updateFamily(family.id, { name: editData.name, description: editData.description, location: editData.location, photo_url: photo_url || undefined });
    if (ok) { await refreshFamily(); setEditOpen(false); toast.success('Family info updated!'); }
    else toast.error('Failed to update family info.');
  };

  const handleInvite = async () => {
    if (!family || !user || !inviteEmail) return;
    setInviting(true);
    const inv = await createInvitation(family.id, user.id, inviteEmail);
    if (inv) {
      const link = `${window.location.origin}/invite/${inv.token}`;
      setInvitations(prev => [inv, ...prev]);
      setInviteEmail('');
      toast.success(`Invitation created for ${inviteEmail}`);
      await navigator.clipboard.writeText(link).catch(() => {});
    } else { toast.error('Failed to create invitation.'); }
    setInviting(false);
  };

  const copyLink = async (token: string) => {
    const link = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(link);
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  };

  const summaryItems = [
    { icon: Users, label: 'Members', value: stats.total_members },
    { icon: TreePine, label: 'Generations', value: stats.generations },
    { icon: Baby, label: 'Parent-Child Links', value: stats.children },
    { icon: Heart, label: 'Marriages', value: stats.marriages },
    { icon: Image, label: 'Photos', value: stats.photos },
    { icon: GitBranch, label: 'Branches', value: stats.branches },
  ];

  if (!family) return <AppLayout><div className="p-8 text-center text-muted-foreground">No family found.</div></AppLayout>;

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-8">
        {/* Family header */}
        <div className="card-heritage overflow-hidden">
          <div className="h-32 md:h-48 relative" style={{ background: 'var(--gradient-hero)' }}>
            {family.photo_url && (
              <img src={family.photo_url} alt={family.name} className="w-full h-full object-cover opacity-40" />
            )}
            <div className="absolute inset-0 flex items-end p-6">
              <div className="flex items-end gap-4 w-full">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border-4 border-white/20 overflow-hidden bg-primary/50 flex items-center justify-center shrink-0">
                  {family.photo_url
                    ? <img src={family.photo_url} alt={family.name} className="w-full h-full object-cover" />
                    : <TreePine className="w-8 h-8 text-white" />}
                </div>
                <div className="flex-1 min-w-0 pb-1">
                  <h1 className="text-xl md:text-3xl font-heading font-bold text-white truncate">{family.name}</h1>
                  {family.location && (
                    <div className="flex items-center gap-1 text-white/70 text-sm mt-1">
                      <MapPin className="w-3 h-3 shrink-0" /><span className="truncate">{family.location}</span>
                    </div>
                  )}
                </div>
                {isAdmin && (
                  <div className="flex gap-2 shrink-0">
                    <Dialog open={editOpen} onOpenChange={setEditOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="border border-white/30 text-white hover:bg-white/10 gap-1">
                          <Edit className="w-3 h-3" /><span className="hidden sm:inline">Edit</span>
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                        <DialogHeader><DialogTitle>Edit Family Info</DialogTitle></DialogHeader>
                        <div className="space-y-4 pt-2">
                          <div><Label>Family Name</Label><Input value={editData.name} onChange={e => setEditData(p => ({ ...p, name: e.target.value }))} className="mt-1.5 px-4 h-10" /></div>
                          <div><Label>Description</Label><Textarea value={editData.description} onChange={e => setEditData(p => ({ ...p, description: e.target.value }))} rows={3} className="mt-1.5 px-4 py-2 resize-none" /></div>
                          <div><Label>Location</Label><Input value={editData.location} onChange={e => setEditData(p => ({ ...p, location: e.target.value }))} className="mt-1.5 px-4 h-10" /></div>
                          <div><Label>New Cover Photo</Label><input type="file" accept="image/*" className="mt-1.5 text-sm" onChange={e => setEditPhotoFile(e.target.files?.[0] || null)} /></div>
                          <Button onClick={handleEditSave} className="w-full">Save Changes</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="gap-1"><UserPlus className="w-3 h-3" /><span className="hidden sm:inline">Invite</span></Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                        <DialogHeader><DialogTitle>Invite Family Member</DialogTitle></DialogHeader>
                        <div className="space-y-4 pt-2">
                          <div className="flex gap-2">
                            <Input type="email" placeholder="member@email.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="flex-1 px-4 h-10" />
                            <Button onClick={handleInvite} disabled={inviting || !inviteEmail} className="shrink-0 gap-1"><Mail className="w-4 h-4" />Send</Button>
                          </div>
                          {invitations.length > 0 && (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              <p className="text-sm font-medium text-muted-foreground">Sent Invitations</p>
                              {invitations.map(inv => (
                                <div key={inv.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted text-sm">
                                  <div className="flex-1 min-w-0"><div className="truncate font-medium">{inv.email}</div>
                                    <Badge variant={inv.status === 'accepted' ? 'default' : 'secondary'} className="text-xs mt-0.5 capitalize">{inv.status}</Badge>
                                  </div>
                                  {inv.status === 'pending' && (
                                    <Button size="icon" variant="ghost" className="shrink-0 w-8 h-8" onClick={() => copyLink(inv.token)}>
                                      {copied === inv.token ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                    </Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </div>
            </div>
          </div>
          {family.description && (
            <div className="px-6 py-4 border-t border-border">
              <p className="text-muted-foreground text-sm">{family.description}</p>
            </div>
          )}
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {summaryItems.map(({ icon: Icon, label, value }) => (
            <div key={label} className="card-heritage p-4 text-center">
              <Icon className="w-5 h-5 text-primary mx-auto mb-2" />
              <div className="text-2xl font-heading font-bold text-foreground">{value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Members */}
          <Card className="card-heritage">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-heading">Family Members ({members.length})</CardTitle>
              <Button variant="ghost" size="sm" asChild className="shrink-0 text-xs gap-1">
                <Link to="/members">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-2">
              {members.slice(0, 6).map(m => (
                <div key={m.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarImage src={(m.profiles as any)?.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {(m.profiles as any)?.full_name?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{(m.profiles as any)?.full_name || (m.profiles as any)?.email || 'Member'}</div>
                  </div>
                  <Badge variant={m.role === 'admin' ? 'default' : 'secondary'} className="text-xs capitalize shrink-0">{m.role}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Upcoming + Activity */}
          <div className="space-y-6">
            <Card className="card-heritage">
              <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Upcoming ({upcoming.length})</CardTitle></CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {upcoming.length === 0
                  ? <p className="text-sm text-muted-foreground py-2">No upcoming dates in the next 60 days.</p>
                  : upcoming.map(d => (
                    <div key={d.id} className="flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-accent shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium truncate block">{d.title}</span>
                        <span className="text-xs text-muted-foreground">{format(parseISO(d.date_value), 'MMMM d')}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs capitalize shrink-0">{d.date_type}</Badge>
                    </div>
                  ))}
              </CardContent>
            </Card>
            <Card className="card-heritage">
              <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Recent Activity</CardTitle></CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                {activity.length === 0
                  ? <p className="text-sm text-muted-foreground py-2">No activity yet.</p>
                  : activity.slice(0, 5).map(a => (
                    <div key={a.id} className="flex items-start gap-2 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-foreground">{a.description}</div>
                        <div className="text-xs text-muted-foreground">{format(parseISO(a.created_at), 'MMM d')}</div>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
