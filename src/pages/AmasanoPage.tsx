import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getPersons, getAllRelations, getMarriages } from '@/lib/api';
import type { FamilyPerson, ParentChildRelation, Marriage } from '@/types/types';
import { Heart, ArrowRight, RefreshCw } from 'lucide-react';

// BFS-based relationship calculator
function calculateRelationship(
  personAId: string,
  personBId: string,
  relations: ParentChildRelation[],
  marriages: Marriage[]
): string {
  if (personAId === personBId) return 'Same person';

  // Build adjacency: for each person, track parents, children, spouses
  type Edge = { to: string; type: 'parent' | 'child' | 'spouse' };
  const graph = new Map<string, Edge[]>();

  const addEdge = (from: string, to: string, type: Edge['type']) => {
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from)!.push({ to, type });
  };

  for (const r of relations) {
    addEdge(r.child_id, r.parent_id, 'parent');
    addEdge(r.parent_id, r.child_id, 'child');
  }
  for (const m of marriages) {
    addEdge(m.person_a_id, m.person_b_id, 'spouse');
    addEdge(m.person_b_id, m.person_a_id, 'spouse');
  }

  // BFS from A to B, tracking path of edge types
  type State = { id: string; path: Edge['type'][] };
  const queue: State[] = [{ id: personAId, path: [] }];
  const visited = new Set<string>([personAId]);

  while (queue.length > 0) {
    const { id, path } = queue.shift()!;
    const edges = graph.get(id) || [];
    for (const edge of edges) {
      if (visited.has(edge.to)) continue;
      const newPath = [...path, edge.type];
      if (edge.to === personBId) {
        return interpretPath(newPath);
      }
      if (newPath.length < 8) {
        visited.add(edge.to);
        queue.push({ id: edge.to, path: newPath });
      }
    }
  }

  return 'No direct relationship found';
}

function interpretPath(path: ('parent' | 'child' | 'spouse')[]): string {
  const s = path.join(',');
  // Direct
  if (s === 'parent') return 'Parent';
  if (s === 'child') return 'Child';
  if (s === 'spouse') return 'Spouse / Partner';
  // Siblings
  if (s === 'parent,child') return 'Sibling';
  // Grandparent / Grandchild
  if (s === 'parent,parent') return 'Grandparent';
  if (s === 'child,child') return 'Grandchild';
  // Great-grandparent
  if (s === 'parent,parent,parent') return 'Great-Grandparent';
  if (s === 'child,child,child') return 'Great-Grandchild';
  // Uncle / Aunt (parent's sibling)
  if (s === 'parent,parent,child') return 'Uncle / Aunt';
  // Nephew / Niece (sibling's child)
  if (s === 'parent,child,child') return 'Nephew / Niece';
  // Cousin (parent's sibling's child)
  if (s === 'parent,parent,child,child') return 'First Cousin';
  // In-laws
  if (s === 'spouse,parent') return 'Parent-in-law';
  if (s === 'parent,spouse') return 'Son/Daughter-in-law';
  if (s === 'spouse,child') return 'Stepchild';
  if (s === 'child,spouse') return 'Child\'s Spouse';
  // Second cousin
  if (s === 'parent,parent,parent,child,child') return 'Second Cousin (once removed)';
  if (s === 'parent,parent,child,child,child') return 'Second Cousin (once removed)';
  // Extended
  const ups = path.filter(x => x === 'parent').length;
  const downs = path.filter(x => x === 'child').length;
  const spouses = path.filter(x => x === 'spouse').length;
  if (spouses === 0) {
    if (ups > 0 && downs === 0) return `${ups === 1 ? '' : ups === 2 ? 'Grand' : 'Great-Grand'}parent` + (ups > 3 ? ` (${ups} generations up)` : '');
    if (downs > 0 && ups === 0) return `${downs === 1 ? '' : downs === 2 ? 'Grand' : 'Great-Grand'}child` + (downs > 3 ? ` (${downs} generations down)` : '');
  }
  return `Distant relative (${path.join(' → ')})`;
}

export default function AmasanoPage() {
  const { family } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [relations, setRelations] = useState<ParentChildRelation[]>([]);
  const [marriages, setMarriages] = useState<Marriage[]>([]);
  const [personA, setPersonA] = useState('');
  const [personB, setPersonB] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const [ps, rs, ms] = await Promise.all([getPersons(family.id), getAllRelations(family.id), getMarriages(family.id)]);
      setPersons(ps);
      setRelations(rs);
      setMarriages(ms);
      setLoading(false);
    };
    load();
  }, [family?.id]);

  const calculate = () => {
    if (!personA || !personB) return;
    const rel = calculateRelationship(personA, personB, relations, marriages);
    setResult(rel);
  };

  const pA = persons.find(p => p.id === personA);
  const pB = persons.find(p => p.id === personB);

  const PersonSelect = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
    <div className="flex-1 min-w-0">
      <label className="text-sm font-medium text-foreground block mb-1.5">{label}</label>
      <Select value={value} onValueChange={v => { onChange(v); setResult(null); }}>
        <SelectTrigger className="h-12">
          <SelectValue placeholder={`Select ${label.toLowerCase()}...`} />
        </SelectTrigger>
        <SelectContent>
          {persons.map(p => (
            <SelectItem key={p.id} value={p.id}>
              <div className="flex items-center gap-2">
                <Avatar className="w-6 h-6 shrink-0">
                  <AvatarImage src={p.photo_url || undefined} />
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">
                    {p.first_name?.[0]}{p.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span>{p.first_name} {p.last_name}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  // Well-known examples to show on first load
  const examples = [
    { label: 'Parent → Child', path: ['parent'] },
    { label: 'Grandparent → Grandchild', path: ['parent', 'parent'] },
    { label: 'Siblings (share a parent)', path: ['parent', 'child'] },
    { label: 'Uncle/Aunt → Nephew/Niece', path: ['parent', 'parent', 'child'] },
    { label: 'First Cousins', path: ['parent', 'parent', 'child', 'child'] },
    { label: 'Spouse/Partner', path: ['spouse'] },
  ];

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-2">
            <Heart className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-foreground">AMASANO</h1>
          <p className="text-muted-foreground">Discover how any two family members are related</p>
        </div>

        {/* Selector */}
        <Card className="card-heritage">
          <CardContent className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row items-end gap-4">
              <PersonSelect value={personA} onChange={setPersonA} label="Person A" />
              <div className="flex items-center justify-center shrink-0 pb-1">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              <PersonSelect value={personB} onChange={setPersonB} label="Person B" />
            </div>
            <Button onClick={calculate} disabled={!personA || !personB || loading} className="w-full h-11 gap-2 text-base">
              <RefreshCw className="w-4 h-4" />Calculate Relationship
            </Button>
          </CardContent>
        </Card>

        {/* Result */}
        {result && pA && pB && (
          <Card className="card-heritage border-primary/30 bg-primary/5">
            <CardContent className="p-8 text-center space-y-6">
              <div className="flex items-center justify-center gap-8">
                <div className="text-center space-y-2">
                  <Avatar className="w-16 h-16 mx-auto border-2 border-primary/30">
                    <AvatarImage src={pA.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-medium text-lg">
                      {pA.first_name?.[0]}{pA.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-heading font-semibold text-foreground">{pA.first_name} {pA.last_name}</div>
                  {pA.generation && <Badge variant="secondary" className="text-xs">Gen {pA.generation}</Badge>}
                </div>
                <div className="flex flex-col items-center gap-2">
                  <Heart className="w-5 h-5 text-destructive" />
                  <div className="text-center max-w-[140px]">
                    <div className="text-2xl font-heading font-bold text-primary leading-tight">{result}</div>
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <Avatar className="w-16 h-16 mx-auto border-2 border-primary/30">
                    <AvatarImage src={pB.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-medium text-lg">
                      {pB.first_name?.[0]}{pB.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-heading font-semibold text-foreground">{pB.first_name} {pB.last_name}</div>
                  {pB.generation && <Badge variant="secondary" className="text-xs">Gen {pB.generation}</Badge>}
                </div>
              </div>
              <div className="text-muted-foreground text-sm">
                <span className="font-semibold text-foreground">{pA.first_name}</span> is the{' '}
                <span className="font-semibold text-primary">{result.toLowerCase()}</span> of{' '}
                <span className="font-semibold text-foreground">{pB.first_name}</span>
              </div>
              <div className="flex justify-center gap-3">
                <Button variant="outline" size="sm" onClick={() => navigate(`/members/${pA.id}`)}>
                  View {pA.first_name}'s Profile
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigate(`/members/${pB.id}`)}>
                  View {pB.first_name}'s Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Relationship reference */}
        <Card className="card-heritage">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading">Relationship Reference</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {examples.map(({ label, path }) => (
                <div key={label} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
                  <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{label}</div>
                    <div className="text-xs text-muted-foreground">{path.join(' → ')}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
