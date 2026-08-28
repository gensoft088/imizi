import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getPersons } from '@/lib/api';
import type { FamilyPerson } from '@/types/types';
import { Layers, Users } from 'lucide-react';

export default function GenerationsPage() {
  const { family } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    getPersons(family.id).then(ps => { setPersons(ps); setLoading(false); });
  }, [family?.id]);

  // Group by generation
  const genMap = new Map<number | string, FamilyPerson[]>();
  for (const p of persons) {
    const key = p.generation ?? 'Unassigned';
    if (!genMap.has(key)) genMap.set(key, []);
    genMap.get(key)!.push(p);
  }
  const sortedGens = [...genMap.keys()].sort((a, b) => {
    if (a === 'Unassigned') return 1;
    if (b === 'Unassigned') return -1;
    return (a as number) - (b as number);
  });

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Generations</h1>
          <p className="text-muted-foreground text-sm mt-1">{sortedGens.length} generation{sortedGens.length !== 1 ? 's' : ''} · {persons.length} total members</p>
        </div>

        {loading ? (
          <div className="space-y-6">{[...Array(3)].map((_, i) => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : persons.length === 0 ? (
          <div className="text-center py-20">
            <Layers className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No members yet</h3>
            <p className="text-muted-foreground">Add family members with generation numbers to see them here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {sortedGens.map(gen => {
              const members = genMap.get(gen) || [];
              const isUnassigned = gen === 'Unassigned';
              return (
                <Card key={String(gen)} className="card-heritage">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isUnassigned ? 'bg-muted' : 'bg-primary/10'}`}>
                        {isUnassigned
                          ? <Users className="w-5 h-5 text-muted-foreground" />
                          : <span className="text-lg font-heading font-bold text-primary">{gen}</span>}
                      </div>
                      <div>
                        <CardTitle className="text-base font-heading">
                          {isUnassigned ? 'Unassigned Generation' : `Generation ${gen}`}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">{members.length} member{members.length !== 1 ? 's' : ''}</p>
                      </div>
                      {!isUnassigned && (
                        <div className="ml-auto">
                          <Badge className="text-xs">Gen {gen}</Badge>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {members.map(m => {
                        const initials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase();
                        return (
                          <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                            onClick={() => navigate(`/members/${m.id}`)}>
                            <Avatar className="w-10 h-10 shrink-0">
                              <AvatarImage src={m.photo_url || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">{initials}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-foreground truncate">{m.first_name} {m.last_name}</div>
                              <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                {m.gender && <span className="text-xs text-muted-foreground capitalize">{m.gender}</span>}
                                {m.date_of_birth && <span className="text-xs text-muted-foreground">· {m.date_of_birth.slice(0, 4)}</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
