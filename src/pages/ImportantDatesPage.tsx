import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getImportantDates, createImportantDate, deleteImportantDate, getPersons } from '@/lib/api';
import type { ImportantDate, FamilyPerson } from '@/types/types';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO, differenceInDays } from 'date-fns';

const DATE_TYPES = ['birthday', 'anniversary', 'event', 'memorial', 'meeting', 'other'];

const typeColors: Record<string, string> = {
  birthday: 'bg-primary/10 text-primary',
  anniversary: 'bg-destructive/10 text-destructive',
  event: 'bg-accent/10 text-accent',
  memorial: 'bg-secondary/30 text-secondary-foreground',
  meeting: 'bg-muted text-muted-foreground',
  other: 'bg-muted text-muted-foreground',
};

export default function ImportantDatesPage() {
  const { family, user, familyRole } = useAuth();
  const [dates, setDates] = useState<ImportantDate[]>([]);
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', date_value: '', date_type: 'birthday', description: '', related_person_id: '', is_recurring: true });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const isAdmin = familyRole === 'admin';

  const load = useCallback(async () => {
    if (!family?.id) return;
    const [ds, ps] = await Promise.all([getImportantDates(family.id), getPersons(family.id)]);
    setDates(ds);
    setPersons(ps);
    setLoading(false);
  }, [family?.id]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !user) return;
    if (!form.title || !form.date_value) { toast.error('Please fill in the required fields.'); return; }
    setSubmitting(true);
    const d = await createImportantDate({
      family_id: family.id, created_by: user.id,
      title: form.title, date_value: form.date_value, date_type: form.date_type as any,
      description: form.description || undefined,
      related_person_id: form.related_person_id || undefined,
      is_recurring: form.is_recurring,
    });
    if (d) {
      toast.success('Important date added!');
      setOpen(false);
      setForm({ title: '', date_value: '', date_type: 'birthday', description: '', related_person_id: '', is_recurring: true });
      await load();
    } else { toast.error('Failed to add date.'); }
    setSubmitting(false);
  };

  const handleDelete = async (id: string, title: string) => {
    const ok = await deleteImportantDate(id);
    if (ok) { setDates(prev => prev.filter(d => d.id !== id)); toast.success(`"${title}" removed.`); }
    else toast.error('Failed to delete date.');
  };

  const getDaysUntil = (d: ImportantDate) => {
    const today = new Date();
    const base = parseISO(d.date_value);
    if (d.is_recurring) {
      const thisYear = new Date(today.getFullYear(), base.getMonth(), base.getDate());
      const candidate = thisYear >= today ? thisYear : new Date(today.getFullYear() + 1, base.getMonth(), base.getDate());
      return differenceInDays(candidate, today);
    }
    return differenceInDays(base, today);
  };

  // Group: upcoming (within 60 days), past
  const upcoming = dates.filter(d => { const diff = getDaysUntil(d); return diff >= 0 && diff <= 60; }).sort((a, b) => getDaysUntil(a) - getDaysUntil(b));
  const all = [...dates].sort((a, b) => a.date_value.localeCompare(b.date_value));

  const DateCard = ({ d }: { d: ImportantDate }) => {
    const daysUntil = getDaysUntil(d);
    const isToday = daysUntil === 0;
    const isSoon = daysUntil >= 0 && daysUntil <= 7;
    return (
      <div className="flex items-start gap-4 p-4 rounded-xl border border-border bg-card hover:shadow-card transition-all">
        <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 ${typeColors[d.date_type] || typeColors.other}`}>
          <span className="text-xs font-bold">{format(parseISO(d.date_value), 'MMM').toUpperCase()}</span>
          <span className="text-lg font-heading font-bold leading-none">{format(parseISO(d.date_value), 'd')}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-foreground flex-1 min-w-0">{d.title}</h3>
            <div className="flex gap-1 shrink-0 flex-wrap">
              <Badge variant="outline" className="text-xs capitalize">{d.date_type}</Badge>
              {d.is_recurring && <Badge variant="secondary" className="text-xs">Recurring</Badge>}
              {isToday && <Badge className="text-xs bg-destructive text-destructive-foreground">Today!</Badge>}
              {isSoon && !isToday && <Badge className="text-xs">In {daysUntil}d</Badge>}
            </div>
          </div>
          {d.description && <p className="text-xs text-muted-foreground mt-1">{d.description}</p>}
          {(d.family_persons as any) && (
            <p className="text-xs text-muted-foreground mt-1">
              Related: {(d.family_persons as any).first_name} {(d.family_persons as any).last_name}
            </p>
          )}
        </div>
        {isAdmin && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <AlertDialogHeader>
                <AlertDialogTitle>Remove this date?</AlertDialogTitle>
                <AlertDialogDescription>"{d.title}" will be permanently removed.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDelete(d.id, d.title)}>Remove</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    );
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Important Dates</h1>
            <p className="text-muted-foreground text-sm mt-1">{dates.length} date{dates.length !== 1 ? 's' : ''} recorded</p>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 shrink-0"><Plus className="w-4 h-4" />Add Date</Button>
              </DialogTrigger>
              <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
                <DialogHeader><DialogTitle className="font-heading">Add Important Date</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="e.g. Jean's Birthday" className="mt-1.5 px-4 h-10" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Date *</Label><Input type="date" value={form.date_value} onChange={e => setForm(p => ({ ...p, date_value: e.target.value }))} required className="mt-1.5 px-3 h-10" /></div>
                    <div>
                      <Label>Type</Label>
                      <Select value={form.date_type} onValueChange={v => setForm(p => ({ ...p, date_type: v }))}>
                        <SelectTrigger className="mt-1.5 h-10 capitalize"><SelectValue /></SelectTrigger>
                        <SelectContent>{DATE_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Related Family Member</Label>
                    <Select value={form.related_person_id} onValueChange={v => setForm(p => ({ ...p, related_person_id: v }))}>
                      <SelectTrigger className="mt-1.5 h-10"><SelectValue placeholder="Select member (optional)" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {persons.map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} className="mt-1.5 px-4 py-2 resize-none" /></div>
                  <div className="flex items-center gap-3">
                    <Checkbox id="recurring" checked={form.is_recurring} onCheckedChange={v => setForm(p => ({ ...p, is_recurring: Boolean(v) }))} />
                    <Label htmlFor="recurring" className="cursor-pointer">Recurring annually</Label>
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Add Date'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : dates.length === 0 ? (
          <div className="text-center py-20">
            <Calendar className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No important dates yet</h3>
            <p className="text-muted-foreground mb-6">Track birthdays, anniversaries, and family events.</p>
            {isAdmin && <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Add First Date</Button>}
          </div>
        ) : (
          <div className="space-y-8">
            {upcoming.length > 0 && (
              <div>
                <h2 className="text-lg font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent" />Upcoming (next 60 days)
                </h2>
                <div className="space-y-3">{upcoming.map(d => <DateCard key={d.id} d={d} />)}</div>
              </div>
            )}
            <div>
              <h2 className="text-lg font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-border" />All Dates
              </h2>
              <div className="space-y-3">{all.map(d => <DateCard key={d.id} d={d} />)}</div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
