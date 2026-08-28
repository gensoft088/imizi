import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { getPersons, getMarriages, createMarriage, deleteMarriage, uploadImage, logActivity } from '@/lib/api';
import type { FamilyPerson, Marriage } from '@/types/types';
import { Plus, Heart, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MarriagesPage() {
  const { family, user, familyRole } = useAuth();
  const navigate = useNavigate();
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [marriages, setMarriages] = useState<Marriage[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ person_a_id: '', person_b_id: '', marriage_date: '', marriage_place: '', notes: '' });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = familyRole === 'admin';

  const load = useCallback(async () => {
    if (!family?.id) return;
    const [ps, ms] = await Promise.all([getPersons(family.id), getMarriages(family.id)]);
    setPersons(ps);
    setMarriages(ms);
  }, [family?.id]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !user) return;
    if (!form.person_a_id || !form.person_b_id) { toast.error('Please select both spouses.'); return; }
    if (form.person_a_id === form.person_b_id) { toast.error('Please select two different people.'); return; }
    // Check for duplicates
    const dup = marriages.find(m =>
      (m.person_a_id === form.person_a_id && m.person_b_id === form.person_b_id) ||
      (m.person_a_id === form.person_b_id && m.person_b_id === form.person_a_id));
    if (dup) { toast.error('A marriage between these two people already exists.'); return; }
    setSubmitting(true);
    try {
      let photo_url: string | null = null;
      if (photoFile) {
        const url = await uploadImage('gallery', `${family.id}/weddings/${Date.now()}`, photoFile);
        photo_url = url;
      }
      const marriage = await createMarriage({
        family_id: family.id, person_a_id: form.person_a_id, person_b_id: form.person_b_id,
        marriage_date: form.marriage_date || null, marriage_place: form.marriage_place || null,
        photo_url, notes: form.notes || null,
      });
      if (!marriage) { toast.error('Failed to record marriage. Please try again.'); return; }
      const personA = persons.find(p => p.id === form.person_a_id);
      const personB = persons.find(p => p.id === form.person_b_id);
      await logActivity(family.id, user.id, 'add_marriage',
        `Recorded marriage between ${personA?.first_name} and ${personB?.first_name}`, 'marriage', marriage.id);
      toast.success('Marriage recorded successfully!');
      setOpen(false);
      setForm({ person_a_id: '', person_b_id: '', marriage_date: '', marriage_place: '', notes: '' });
      setPhotoFile(null); setPhotoPreview(null);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await deleteMarriage(id);
    if (ok) { setMarriages(prev => prev.filter(m => m.id !== id)); toast.success('Marriage record removed.'); }
    else toast.error('Failed to remove marriage record.');
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Marriages</h1>
            <p className="text-muted-foreground text-sm mt-1">{marriages.length} marriage{marriages.length !== 1 ? 's' : ''} recorded</p>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 shrink-0"><Plus className="w-4 h-4" />Add Marriage</Button>
              </DialogTrigger>
              <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
                <DialogHeader><DialogTitle className="font-heading">Record a Marriage</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Person A (Spouse 1) *</Label>
                      <Select value={form.person_a_id} onValueChange={v => setForm(p => ({ ...p, person_a_id: v }))}>
                        <SelectTrigger className="mt-1.5 h-9"><SelectValue placeholder="Select person" /></SelectTrigger>
                        <SelectContent>{persons.map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Person B (Spouse 2) *</Label>
                      <Select value={form.person_b_id} onValueChange={v => setForm(p => ({ ...p, person_b_id: v }))}>
                        <SelectTrigger className="mt-1.5 h-9"><SelectValue placeholder="Select person" /></SelectTrigger>
                        <SelectContent>{persons.map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Marriage Date</Label><Input type="date" value={form.marriage_date} onChange={e => setForm(p => ({ ...p, marriage_date: e.target.value }))} className="mt-1.5 px-3 h-9" /></div>
                    <div><Label>Marriage Place</Label><Input value={form.marriage_place} onChange={e => setForm(p => ({ ...p, marriage_place: e.target.value }))} placeholder="City, Country" className="mt-1.5 px-3 h-9" /></div>
                  </div>
                  <div><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Additional notes..." className="mt-1.5 px-3 h-9" /></div>
                  <div>
                    <Label>Wedding Photo</Label>
                    <label className="mt-1.5 flex items-center gap-3 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                      {photoPreview ? <img src={photoPreview} alt="" className="h-14 w-20 object-cover rounded" />
                        : <Upload className="w-6 h-6 text-muted-foreground" />}
                      <span className="text-sm text-muted-foreground">{photoFile ? photoFile.name : 'Click to upload wedding photo'}</span>
                      <input type="file" className="hidden" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
                    </label>
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={submitting}>{submitting ? 'Recording...' : 'Record Marriage'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {marriages.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No marriages recorded yet</h3>
            <p className="text-muted-foreground mb-6">Record marriages to show spouse relationships in member profiles and the family tree.</p>
            {isAdmin && <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Add Marriage</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {marriages.map(m => {
              const personA = m.person_a as FamilyPerson;
              const personB = m.person_b as FamilyPerson;
              const initA = `${personA?.first_name?.[0] || ''}${personA?.last_name?.[0] || ''}`.toUpperCase();
              const initB = `${personB?.first_name?.[0] || ''}${personB?.last_name?.[0] || ''}`.toUpperCase();
              return (
                <Card key={m.id} className="card-heritage overflow-hidden">
                  {m.photo_url && (
                    <div className="h-36 overflow-hidden">
                      <img src={m.photo_url} alt="Wedding" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex -space-x-3">
                        <Avatar className="w-12 h-12 border-2 border-card">
                          <AvatarImage src={personA?.photo_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">{initA}</AvatarFallback>
                        </Avatar>
                        <Avatar className="w-12 h-12 border-2 border-card">
                          <AvatarImage src={personB?.photo_url || undefined} />
                          <AvatarFallback className="bg-accent/10 text-accent text-sm">{initB}</AvatarFallback>
                        </Avatar>
                      </div>
                      <Heart className="w-4 h-4 text-destructive" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate cursor-pointer hover:text-primary"
                          onClick={() => navigate(`/members/${personA?.id}`)}>
                          {personA?.first_name} {personA?.last_name}
                        </div>
                        <div className="text-sm text-muted-foreground truncate cursor-pointer hover:text-primary"
                          onClick={() => navigate(`/members/${personB?.id}`)}>
                          {personB?.first_name} {personB?.last_name}
                        </div>
                      </div>
                    </div>
                    {(m.marriage_date || m.marriage_place) && (
                      <div className="text-xs text-muted-foreground space-y-1 mb-4">
                        {m.marriage_date && <div>Date: {format(new Date(m.marriage_date + 'T00:00:00'), 'MMMM d, yyyy')}</div>}
                        {m.marriage_place && <div>Place: {m.marriage_place}</div>}
                        {m.notes && <div className="italic">{m.notes}</div>}
                      </div>
                    )}
                    {isAdmin && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="w-full gap-2 text-destructive hover:text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-3.5 h-3.5" />Remove Record
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove this marriage record?</AlertDialogTitle>
                            <AlertDialogDescription>This will remove the marriage record and spouse relationship for both profiles.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDelete(m.id)}>Remove</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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
