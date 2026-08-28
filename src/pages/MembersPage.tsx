import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { getPersons, getBranches, deletePerson, logActivity } from '@/lib/api';
import type { FamilyPerson, FamilyBranch } from '@/types/types';
import { UserPlus, Search, Filter, Trash2, Eye, Users } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MembersPage() {
  const { family, user, familyRole } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [branches, setBranches] = useState<FamilyBranch[]>([]);
  const [search, setSearch] = useState('');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterGen, setFilterGen] = useState('all');
  const [filterGender, setFilterGender] = useState('all');
  const [loading, setLoading] = useState(true);

  const isAdmin = familyRole === 'admin';

  const load = useCallback(async () => {
    if (!family?.id) return;
    const [p, b] = await Promise.all([getPersons(family.id), getBranches(family.id)]);
    setPersons(p);
    setBranches(b);
    setLoading(false);
  }, [family?.id]);

  useEffect(() => { load(); }, [load]);

  const filtered = persons.filter(p => {
    const name = `${p.first_name} ${p.middle_name || ''} ${p.last_name || ''}`.toLowerCase();
    if (search && !name.includes(search.toLowerCase())) return false;
    if (filterBranch !== 'all' && p.branch_id !== filterBranch) return false;
    if (filterGen !== 'all' && String(p.generation) !== filterGen) return false;
    if (filterGender !== 'all' && p.gender !== filterGender) return false;
    return true;
  });

  const handleDelete = async (id: string, name: string) => {
    const ok = await deletePerson(id);
    if (ok) {
      setPersons(prev => prev.filter(p => p.id !== id));
      if (user && family) await logActivity(family.id, user.id, 'delete_person', `Removed ${name} from the family`);
      toast.success(`${name} has been removed from the family.`);
    } else {
      toast.error('Failed to remove member. Please try again.');
    }
  };

  const generations = [...new Set(persons.map(p => p.generation).filter(Boolean))].sort((a, b) => (a ?? 0) - (b ?? 0));

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Family Members</h1>
            <p className="text-muted-foreground text-sm mt-1">{filtered.length} of {persons.length} members</p>
          </div>
          {isAdmin && (
            <Button onClick={() => navigate('/members/add')} className="gap-2 shrink-0">
              <UserPlus className="w-4 h-4" />Add Member
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search members..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 pr-4 h-9" />
          </div>
          <Select value={filterBranch} onValueChange={setFilterBranch}>
            <SelectTrigger className="w-40 h-9"><Filter className="w-3 h-3 mr-1" /><SelectValue placeholder="Branch" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterGen} onValueChange={setFilterGen}>
            <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Generation" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Gens</SelectItem>
              {generations.map(g => <SelectItem key={g} value={String(g)}>Gen {g}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterGender} onValueChange={setFilterGender}>
            <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Gender" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="h-52 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No members found</h3>
            <p className="text-muted-foreground mb-6">
              {persons.length === 0 ? 'Start building your family tree by adding the first member.' : 'Try adjusting your search or filters.'}
            </p>
            {isAdmin && persons.length === 0 && (
              <Button onClick={() => navigate('/members/add')} className="gap-2"><UserPlus className="w-4 h-4" />Add First Member</Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(person => {
              const initials = `${person.first_name?.[0] || ''}${person.last_name?.[0] || ''}`.toUpperCase();
              const fullName = `${person.first_name} ${person.last_name || ''}`.trim();
              return (
                <div key={person.id} className="card-heritage p-5 hover:shadow-hover transition-all hover:-translate-y-0.5 flex flex-col h-full">
                  <div className="flex items-start gap-4 mb-4">
                    <Avatar className="w-14 h-14 shrink-0">
                      <AvatarImage src={person.photo_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary font-medium">{initials || 'FM'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-heading font-semibold text-foreground truncate">{fullName}</h3>
                      {person.occupation && <p className="text-xs text-muted-foreground mt-0.5 truncate">{person.occupation}</p>}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {person.gender && <Badge variant="outline" className="text-xs capitalize">{person.gender}</Badge>}
                        {person.generation && <Badge variant="secondary" className="text-xs">Gen {person.generation}</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 flex-1 text-xs text-muted-foreground">
                    {person.date_of_birth && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-foreground/70">Born:</span>
                        <span>{format(new Date(person.date_of_birth + 'T00:00:00'), 'MMMM d, yyyy')}</span>
                      </div>
                    )}
                    {(person.family_branches as any)?.name && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-foreground/70">Branch:</span>
                        <span className="truncate">{(person.family_branches as any).name}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                    <Button variant="secondary" size="sm" className="flex-1 gap-1 h-8" asChild>
                      <Link to={`/members/${person.id}`}><Eye className="w-3 h-3" />View</Link>
                    </Button>
                    {isAdmin && (
                      <>
                        <Button variant="outline" size="sm" className="h-8 px-3" asChild>
                          <Link to={`/members/${person.id}/edit`}>Edit</Link>
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove {fullName}?</AlertDialogTitle>
                              <AlertDialogDescription>This will permanently remove this person and all their relationships from the family tree.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDelete(person.id, fullName)}>Remove</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
