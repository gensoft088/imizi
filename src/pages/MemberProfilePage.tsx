import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getPerson, getPersonRelations } from '@/lib/api';
import type { FamilyPerson } from '@/types/types';
import { ArrowLeft, Edit, TreePine, Phone, Mail, MapPin, Briefcase, Calendar, GitBranch, Users } from 'lucide-react';
import { format } from 'date-fns';

function MiniPersonCard({ person }: { person: FamilyPerson }) {
  const initials = `${person.first_name?.[0] || ''}${person.last_name?.[0] || ''}`.toUpperCase();
  return (
    <Link to={`/members/${person.id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
      <Avatar className="w-10 h-10 shrink-0">
        <AvatarImage src={person.photo_url || undefined} />
        <AvatarFallback className="bg-primary/10 text-primary text-xs">{initials || 'FM'}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-foreground truncate">{person.first_name} {person.last_name}</div>
        {person.generation && <div className="text-xs text-muted-foreground">Gen {person.generation}</div>}
      </div>
    </Link>
  );
}

export default function MemberProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { familyRole } = useAuth();
  const [person, setPerson] = useState<FamilyPerson | null>(null);
  const [relations, setRelations] = useState<{ parents: FamilyPerson[]; children: FamilyPerson[]; spouses: FamilyPerson[]; siblings: FamilyPerson[] }>({ parents: [], children: [], spouses: [], siblings: [] });
  const [loading, setLoading] = useState(true);

  const isAdmin = familyRole === 'admin';

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const [p, r] = await Promise.all([
        getPerson(id),
        getPersonRelations(id, '').catch(() => ({ parents: [], children: [], spouses: [], siblings: [] })),
      ]);
      setPerson(p);
      setRelations(r);
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) return <AppLayout><div className="p-8 flex items-center justify-center"><div className="text-muted-foreground">Loading profile...</div></div></AppLayout>;
  if (!person) return <AppLayout><div className="p-8 text-center text-muted-foreground">Member not found.</div></AppLayout>;

  const fullName = `${person.first_name} ${person.middle_name ? person.middle_name + ' ' : ''}${person.last_name || ''}`.trim();
  const initials = `${person.first_name?.[0] || ''}${person.last_name?.[0] || ''}`.toUpperCase();

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
        {/* Back + actions */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" /></Button>
          <div className="flex-1 min-w-0" />
          <Button variant="secondary" size="sm" asChild>
            <Link to={`/tree?person=${person.id}`} className="gap-2"><TreePine className="w-4 h-4" />View in Tree</Link>
          </Button>
          {isAdmin && (
            <Button size="sm" asChild>
              <Link to={`/members/${person.id}/edit`} className="gap-2"><Edit className="w-4 h-4" />Edit</Link>
            </Button>
          )}
        </div>

        {/* Header card */}
        <Card className="card-heritage overflow-hidden">
          <div className="h-24 md:h-36" style={{ background: 'var(--gradient-hero)' }} />
          <CardContent className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row items-start gap-5 -mt-10 md:-mt-14">
              <Avatar className="w-20 h-20 md:w-28 md:h-28 border-4 border-card shadow-lg shrink-0">
                <AvatarImage src={person.photo_url || undefined} className="object-cover" />
                <AvatarFallback className="bg-primary/20 text-primary text-2xl font-medium">{initials || 'FM'}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 pt-2 md:pt-14">
                <h1 className="text-2xl font-heading font-bold text-foreground">{fullName}</h1>
                <div className="flex flex-wrap gap-2 mt-2">
                  {person.gender && <Badge variant="outline" className="capitalize">{person.gender}</Badge>}
                  {person.generation && <Badge variant="secondary">Generation {person.generation}</Badge>}
                  {(person.family_branches as any)?.name && <Badge className="gap-1"><GitBranch className="w-3 h-3" />{(person.family_branches as any).name}</Badge>}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left: details */}
          <div className="md:col-span-2 space-y-6">
            {person.biography && (
              <Card className="card-heritage">
                <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Biography</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{person.biography}</p>
                </CardContent>
              </Card>
            )}

            <Card className="card-heritage">
              <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Personal Information</CardTitle></CardHeader>
              <CardContent className="px-5 pb-5 space-y-3">
                {person.date_of_birth && (
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Date of Birth</div>
                      <div className="text-sm font-medium">{format(new Date(person.date_of_birth + 'T00:00:00'), 'MMMM d, yyyy')}</div></div>
                  </div>
                )}
                {person.place_of_birth && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Place of Birth</div><div className="text-sm font-medium">{person.place_of_birth}</div></div>
                  </div>
                )}
                {person.occupation && (
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Occupation</div><div className="text-sm font-medium">{person.occupation}</div></div>
                  </div>
                )}
                {person.address && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Address</div><div className="text-sm font-medium">{person.address}</div></div>
                  </div>
                )}
                {person.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Email</div><div className="text-sm font-medium">{person.email}</div></div>
                  </div>
                )}
                {person.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div><div className="text-xs text-muted-foreground">Phone</div><div className="text-sm font-medium">{person.phone}</div></div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: relations */}
          <div className="space-y-4">
            {relations.spouses.length > 0 && (
              <Card className="card-heritage">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-heading flex items-center gap-2"><Users className="w-4 h-4" />Spouse</CardTitle></CardHeader>
                <CardContent className="px-3 pb-3">
                  {relations.spouses.map(p => <MiniPersonCard key={p.id} person={p} />)}
                </CardContent>
              </Card>
            )}
            {relations.parents.length > 0 && (
              <Card className="card-heritage">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-heading">Parents</CardTitle></CardHeader>
                <CardContent className="px-3 pb-3">
                  {relations.parents.map(p => <MiniPersonCard key={p.id} person={p} />)}
                </CardContent>
              </Card>
            )}
            {relations.children.length > 0 && (
              <Card className="card-heritage">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-heading">Children ({relations.children.length})</CardTitle></CardHeader>
                <CardContent className="px-3 pb-3">
                  {relations.children.map(p => <MiniPersonCard key={p.id} person={p} />)}
                </CardContent>
              </Card>
            )}
            {relations.siblings.length > 0 && (
              <Card className="card-heritage">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-heading">Siblings ({relations.siblings.length})</CardTitle></CardHeader>
                <CardContent className="px-3 pb-3">
                  {relations.siblings.map(p => <MiniPersonCard key={p.id} person={p} />)}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
