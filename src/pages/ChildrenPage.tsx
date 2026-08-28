import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getPersons, addParentChildRelation, getAllRelations, logActivity } from '@/lib/api';
import type { FamilyPerson, ParentChildRelation } from '@/types/types';
import { createPerson, uploadImage } from '@/lib/api';
import { Plus, Baby, Users } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function ChildrenPage() {
  const { family, user, familyRole } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [relations, setRelations] = useState<ParentChildRelation[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ first_name: '', middle_name: '', last_name: '', gender: '', dob: '', place: '', notes: '', father_id: '', mother_id: '' });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = familyRole === 'admin';

  const load = useCallback(async () => {
    if (!family?.id) return;
    const [ps, rs] = await Promise.all([getPersons(family.id), getAllRelations(family.id)]);
    setPersons(ps);
    setRelations(rs);
  }, [family?.id]);

  useEffect(() => { load(); }, [load]);

  // Build child list with parent info
  const childIds = [...new Set(relations.map(r => r.child_id))];
  const children = persons.filter(p => childIds.includes(p.id));
  const personMap = new Map(persons.map(p => [p.id, p]));

  const getParents = (childId: string) => {
    return relations.filter(r => r.child_id === childId).map(r => personMap.get(r.parent_id)).filter(Boolean) as FamilyPerson[];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !user) return;
    if (!form.first_name.trim()) { toast.error('Please enter the child\'s first name.'); return; }
    setSubmitting(true);
    try {
      let photo_url: string | null = null;
      if (photoFile) {
        const url = await uploadImage('family-photos', `${family.id}/${user.id}/${Date.now()}`, photoFile);
        photo_url = url;
      }
      const child = await createPerson({
        family_id: family.id, created_by: user.id,
        first_name: form.first_name.trim(), middle_name: form.middle_name || null,
        last_name: form.last_name || null, gender: (form.gender as any) || null,
        date_of_birth: form.dob || null, place_of_birth: form.place || null,
        biography: form.notes || null, photo_url,
      });
      if (!child) { toast.error('Failed to add child. Please try again.'); return; }
      if (form.father_id) await addParentChildRelation(family.id, form.father_id, child.id);
      if (form.mother_id && form.mother_id !== form.father_id) await addParentChildRelation(family.id, form.mother_id, child.id);
      await logActivity(family.id, user.id, 'add_child', `Added ${form.first_name} ${form.last_name} as a new child`, 'person', child.id);
      toast.success(`${form.first_name} has been added to the family!`);
      setOpen(false);
      setForm({ first_name: '', middle_name: '', last_name: '', gender: '', dob: '', place: '', notes: '', father_id: '', mother_id: '' });
      setPhotoFile(null); setPhotoPreview(null);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Children</h1>
            <p className="text-muted-foreground text-sm mt-1">{children.length} children in the family tree</p>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 shrink-0"><Plus className="w-4 h-4" />Add New Child</Button>
              </DialogTrigger>
              <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
                <DialogHeader><DialogTitle className="font-heading">Add New Child</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary transition-colors shrink-0 relative">
                      {photoPreview ? <img src={photoPreview} className="w-full h-full object-cover" alt="" />
                        : <Baby className="w-6 h-6 text-muted-foreground" />}
                      <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*"
                        onChange={e => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
                    </div>
                    <div className="text-sm text-muted-foreground">Click to upload a photo (optional)</div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-3 sm:col-span-1"><Label>First Name *</Label><Input value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} required placeholder="First" className="mt-1.5 px-3 h-9" /></div>
                    <div className="col-span-3 sm:col-span-1"><Label>Middle Name</Label><Input value={form.middle_name} onChange={e => setForm(p => ({ ...p, middle_name: e.target.value }))} placeholder="Middle" className="mt-1.5 px-3 h-9" /></div>
                    <div className="col-span-3 sm:col-span-1"><Label>Last Name</Label><Input value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} placeholder="Last" className="mt-1.5 px-3 h-9" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Gender</Label>
                      <Select value={form.gender} onValueChange={v => setForm(p => ({ ...p, gender: v }))}>
                        <SelectTrigger className="mt-1.5 h-9"><SelectValue placeholder="Gender" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Date of Birth</Label><Input type="date" value={form.dob} onChange={e => setForm(p => ({ ...p, dob: e.target.value }))} className="mt-1.5 px-3 h-9" /></div>
                  </div>
                  <div><Label>Place of Birth</Label><Input value={form.place} onChange={e => setForm(p => ({ ...p, place: e.target.value }))} placeholder="City, Country" className="mt-1.5 px-3 h-9" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Father</Label>
                      <Select value={form.father_id} onValueChange={v => setForm(p => ({ ...p, father_id: v }))}>
                        <SelectTrigger className="mt-1.5 h-9"><SelectValue placeholder="Select father" /></SelectTrigger>
                        <SelectContent>{persons.filter(p => p.gender !== 'female').map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Mother</Label>
                      <Select value={form.mother_id} onValueChange={v => setForm(p => ({ ...p, mother_id: v }))}>
                        <SelectTrigger className="mt-1.5 h-9"><SelectValue placeholder="Select mother" /></SelectTrigger>
                        <SelectContent>{persons.filter(p => p.gender !== 'male').map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any notes..." className="mt-1.5 px-3 h-9" /></div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={submitting}>{submitting ? 'Adding...' : 'Add Child'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {children.length === 0 ? (
          <div className="text-center py-20">
            <Baby className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No children recorded yet</h3>
            <p className="text-muted-foreground mb-6">Add parent-child relationships to start building generations.</p>
            {isAdmin && <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Add New Child</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {children.map(child => {
              const parents = getParents(child.id);
              const initials = `${child.first_name?.[0] || ''}${child.last_name?.[0] || ''}`.toUpperCase();
              return (
                <Card key={child.id} className="card-heritage hover:shadow-hover transition-all hover:-translate-y-0.5 cursor-pointer"
                  onClick={() => navigate(`/members/${child.id}`)}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4 mb-4">
                      <Avatar className="w-12 h-12 shrink-0">
                        <AvatarImage src={child.photo_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-semibold text-foreground text-sm truncate">{child.first_name} {child.last_name}</h3>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {child.gender && <Badge variant="outline" className="text-xs capitalize">{child.gender}</Badge>}
                          {child.generation && <Badge variant="secondary" className="text-xs">Gen {child.generation}</Badge>}
                        </div>
                      </div>
                    </div>
                    {child.date_of_birth && (
                      <div className="text-xs text-muted-foreground mb-3">
                        Born: {format(new Date(child.date_of_birth + 'T00:00:00'), 'MMM d, yyyy')}
                      </div>
                    )}
                    {parents.length > 0 && (
                      <div className="flex items-center gap-2 pt-3 border-t border-border">
                        <Users className="w-3 h-3 text-muted-foreground shrink-0" />
                        <div className="flex gap-1 flex-wrap">
                          {parents.map(p => (
                            <span key={p.id} className="text-xs text-muted-foreground">{p.first_name} {p.last_name}</span>
                          ))}
                        </div>
                      </div>
                    )}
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
