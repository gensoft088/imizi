import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getPersons, getBranches } from '@/lib/api';
import type { FamilyPerson, FamilyBranch } from '@/types/types';
import { Search, Users, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';

export default function SearchPage() {
  const { family } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [branches, setBranches] = useState<FamilyBranch[]>([]);
  const [search, setSearch] = useState('');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterGen, setFilterGen] = useState('all');
  const [filterGender, setFilterGender] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    Promise.all([getPersons(family.id), getBranches(family.id)]).then(([ps, bs]) => {
      setPersons(ps); setBranches(bs); setLoading(false);
    });
  }, [family?.id]);

  const filtered = persons.filter(p => {
    const name = `${p.first_name} ${p.middle_name || ''} ${p.last_name || ''}`.toLowerCase();
    if (search && !name.includes(search.toLowerCase())) return false;
    if (filterBranch !== 'all' && p.branch_id !== filterBranch) return false;
    if (filterGen !== 'all' && String(p.generation) !== filterGen) return false;
    if (filterGender !== 'all' && p.gender !== filterGender) return false;
    return true;
  });

  const generations = [...new Set(persons.map(p => p.generation).filter(Boolean))].sort((a, b) => (a ?? 0) - (b ?? 0));

  const isFiltered = search || filterBranch !== 'all' || filterGen !== 'all' || filterGender !== 'all';

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Search Family</h1>
          <p className="text-muted-foreground text-sm mt-1">Find members across your entire family tree</p>
        </div>

        {/* Search + filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search by name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-12 pr-4 h-12 text-base"
              autoFocus
            />
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
            <Select value={filterBranch} onValueChange={setFilterBranch}>
              <SelectTrigger className="w-40 h-9"><SelectValue placeholder="All Branches" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterGen} onValueChange={setFilterGen}>
              <SelectTrigger className="w-36 h-9"><SelectValue placeholder="All Gens" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Generations</SelectItem>
                {generations.map(g => <SelectItem key={g} value={String(g)}>Generation {g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterGender} onValueChange={setFilterGender}>
              <SelectTrigger className="w-32 h-9"><SelectValue placeholder="All" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Genders</SelectItem>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results count */}
        {isFiltered && (
          <p className="text-sm text-muted-foreground">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''} found
          </p>
        )}

        {/* Results */}
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}</div>
        ) : !isFiltered ? (
          <div className="text-center py-16">
            <Search className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">Type a name or apply filters to search</p>
            <p className="text-xs text-muted-foreground mt-1">{persons.length} members in your family</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No members match your search</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(p => {
              const initials = `${p.first_name?.[0] || ''}${p.last_name?.[0] || ''}`.toUpperCase();
              const branchName = (p.family_branches as any)?.name;
              return (
                <div key={p.id}
                  className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-card cursor-pointer transition-all"
                  onClick={() => navigate(`/members/${p.id}`)}>
                  <Avatar className="w-12 h-12 shrink-0">
                    <AvatarImage src={p.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">{initials || 'FM'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-heading font-semibold text-foreground truncate">
                      {p.first_name} {p.middle_name ? p.middle_name + ' ' : ''}{p.last_name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-x-3">
                      {p.date_of_birth && <span>b. {format(new Date(p.date_of_birth + 'T00:00:00'), 'MMMM d, yyyy')}</span>}
                      {p.place_of_birth && <span>{p.place_of_birth}</span>}
                      {p.occupation && <span>{p.occupation}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap justify-end">
                    {p.gender && <Badge variant="outline" className="text-xs capitalize">{p.gender}</Badge>}
                    {p.generation && <Badge variant="secondary" className="text-xs">Gen {p.generation}</Badge>}
                    {branchName && <Badge className="text-xs">{branchName}</Badge>}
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
