import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getFamilyStats, getPersons, getActivityLog,
  getUpcomingDates, getGalleryPhotos
} from '@/lib/api';
import type { FamilyPerson, ActivityLog, ImportantDate, GalleryPhoto } from '@/types/types';
import { Users, TreePine, Baby, Heart, Image, GitBranch, Calendar, ArrowRight, Star, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number | string; color: string }) {
  return (
    <Card className="card-heritage hover:shadow-hover transition-all hover:-translate-y-0.5 h-full">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
        <div className="text-3xl font-heading font-bold text-foreground mb-1">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}

function PersonAvatar({ person }: { person: FamilyPerson }) {
  const initials = `${person.first_name?.[0] || ''}${person.last_name?.[0] || ''}`.toUpperCase();
  return (
    <Link to={`/members/${person.id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
      <Avatar className="w-10 h-10 shrink-0">
        <AvatarImage src={person.photo_url || undefined} />
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">{initials || 'FM'}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-foreground truncate">
          {person.first_name} {person.last_name}
        </div>
        {person.generation && <div className="text-xs text-muted-foreground">Generation {person.generation}</div>}
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { family, user } = useAuth();
  const [stats, setStats] = useState({ total_members: 0, generations: 0, children: 0, marriages: 0, photos: 0, branches: 0 });
  const [recentMembers, setRecentMembers] = useState<FamilyPerson[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [upcoming, setUpcoming] = useState<ImportantDate[]>([]);
  const [recentPhotos, setRecentPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const [s, persons, acts, upDates, photos] = await Promise.all([
        getFamilyStats(family.id),
        getPersons(family.id),
        getActivityLog(family.id, 10),
        getUpcomingDates(family.id, 60),
        getGalleryPhotos(family.id),
      ]);
      setStats(s);
      setRecentMembers(persons.slice(0, 6));
      setActivity(acts);
      setUpcoming(upDates.slice(0, 5));
      setRecentPhotos(photos.slice(0, 6));
      setLoading(false);
    };
    load();
  }, [family?.id]);

  const statItems = [
    { icon: Users, label: 'Total Members', value: stats.total_members, color: 'bg-primary' },
    { icon: TreePine, label: 'Generations', value: stats.generations || '—', color: 'bg-accent' },
    { icon: Baby, label: 'Parent-Child Links', value: stats.children, color: 'bg-secondary' },
    { icon: Heart, label: 'Marriages', value: stats.marriages, color: 'bg-destructive' },
    { icon: Image, label: 'Photos', value: stats.photos, color: 'bg-primary' },
    { icon: GitBranch, label: 'Branches', value: stats.branches, color: 'bg-accent' },
  ];

  if (!family) return (
    <AppLayout>
      <div className="p-8 text-center">
        <p className="text-muted-foreground mb-4">You haven't joined a family yet.</p>
        <Button asChild><Link to="/create-family">Create Family Space</Link></Button>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">
            {family.name}
          </h1>
          <p className="text-muted-foreground mt-1">Welcome back — here's your family at a glance</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statItems.map(item => <StatCard key={item.label} {...item} />)}
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Members */}
          <Card className="card-heritage lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-heading">Recent Members</CardTitle>
              <Button variant="ghost" size="sm" asChild className="shrink-0">
                <Link to="/members" className="gap-1 text-xs">View all <ArrowRight className="w-3 h-3" /></Link>
              </Button>
            </CardHeader>
            <CardContent className="px-3 pb-4">
              {loading ? (
                <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-muted rounded-lg animate-pulse" />)}</div>
              ) : recentMembers.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No members yet
                </div>
              ) : recentMembers.map(p => <PersonAvatar key={p.id} person={p} />)}
            </CardContent>
          </Card>

          {/* Upcoming Dates */}
          <Card className="card-heritage lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-heading">Upcoming Dates</CardTitle>
              <Button variant="ghost" size="sm" asChild className="shrink-0">
                <Link to="/dates" className="gap-1 text-xs">View all <ArrowRight className="w-3 h-3" /></Link>
              </Button>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              {loading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}</div>
              ) : upcoming.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No upcoming dates
                </div>
              ) : upcoming.map(d => (
                <div key={d.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex flex-col items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-accent">{format(parseISO(d.date_value), 'MMM')}</span>
                    <span className="text-sm font-bold text-accent">{format(parseISO(d.date_value), 'd')}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{d.title}</div>
                    <Badge variant="secondary" className="text-xs mt-1 capitalize">{d.date_type}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Activity */}
          <Card className="card-heritage lg:col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              {loading ? (
                <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />)}</div>
              ) : activity.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No activity yet
                </div>
              ) : activity.map(a => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-foreground">{a.description}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {format(parseISO(a.created_at), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Gallery preview */}
        {recentPhotos.length > 0 && (
          <Card className="card-heritage">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-heading">Recent Photos</CardTitle>
              <Button variant="ghost" size="sm" asChild className="shrink-0">
                <Link to="/gallery" className="gap-1 text-xs">View gallery <ArrowRight className="w-3 h-3" /></Link>
              </Button>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {recentPhotos.map(p => (
                  <Link key={p.id} to="/gallery" className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-90 transition-opacity">
                    <img src={p.photo_url} alt={p.title || ''} className="w-full h-full object-cover" loading="lazy" />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
