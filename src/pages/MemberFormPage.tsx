import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getPersons, getBranches, createPerson, updatePerson, getPerson, uploadImage, addParentChildRelation, deleteParentChildRelation, getPersonRelations, logActivity } from '@/lib/api';
import type { FamilyPerson, FamilyBranch } from '@/types/types';
import { Upload, X, ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';

const emptyForm = {
  first_name: '', middle_name: '', last_name: '', gender: '' as 'male' | 'female' | 'other' | '',
  date_of_birth: '', place_of_birth: '', phone: '', email: '', address: '',
  occupation: '', biography: '', branch_id: '', generation: '',
};

export default function MemberFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const { family, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...emptyForm });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [branches, setBranches] = useState<FamilyBranch[]>([]);
  const [selectedParents, setSelectedParents] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const [ps, bs] = await Promise.all([getPersons(family.id), getBranches(family.id)]);
      setPersons(ps);
      setBranches(bs);
      if (isEdit && id) {
        const [person, rels] = await Promise.all([getPerson(id), getPersonRelations(id, family.id)]);
        if (person) {
          setForm({
            first_name: person.first_name, middle_name: person.middle_name || '', last_name: person.last_name || '',
            gender: (person.gender || '') as any, date_of_birth: person.date_of_birth || '',
            place_of_birth: person.place_of_birth || '', phone: person.phone || '', email: person.email || '',
            address: person.address || '', occupation: person.occupation || '', biography: person.biography || '',
            branch_id: person.branch_id || '', generation: person.generation ? String(person.generation) : '',
          });
          if (person.photo_url) setPhotoPreview(person.photo_url);
          setSelectedParents(rels.parents.map(p => p.id));
        }
      }
      setLoading(false);
    };
    load();
  }, [family?.id, id, isEdit]);

  const field = (key: keyof typeof emptyForm) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(p => ({ ...p, [key]: e.target.value })),
  });

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const toggleParent = (pid: string) => {
    setSelectedParents(prev => prev.includes(pid) ? prev.filter(x => x !== pid) : prev.length < 2 ? [...prev, pid] : prev);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !user) return;
    if (!form.first_name.trim()) { toast.error('Please enter the first name.'); return; }
    setSubmitting(true);
    try {
      let photo_url: string | undefined = photoPreview && !photoFile ? photoPreview : undefined;
      if (photoFile) {
        const url = await uploadImage('family-photos', `${family.id}/${user.id}/${Date.now()}`, photoFile);
        if (url) photo_url = url;
        else { toast.error('Photo upload failed. Please try again.'); return; }
      }
      const data: Partial<FamilyPerson> & { family_id: string; first_name: string; created_by: string } = {
        family_id: family.id, created_by: user.id,
        first_name: form.first_name.trim(),
        middle_name: form.middle_name || null,
        last_name: form.last_name || null,
        gender: (form.gender as any) || null,
        date_of_birth: form.date_of_birth || null,
        place_of_birth: form.place_of_birth || null,
        phone: form.phone || null,
        email: form.email || null,
        address: form.address || null,
        occupation: form.occupation || null,
        biography: form.biography || null,
        branch_id: form.branch_id || null,
        generation: form.generation ? parseInt(form.generation) : null,
        photo_url: photo_url || null,
      };

      if (isEdit && id) {
        const ok = await updatePerson(id, data);
        if (!ok) { toast.error('Failed to update member. Please try again.'); return; }
        // Update parent relationships
        const rels = await getPersonRelations(id, family.id);
        const oldParentIds = rels.parents.map(p => p.id);
        const toAdd = selectedParents.filter(pid => !oldParentIds.includes(pid));
        const toRemove = oldParentIds.filter(pid => !selectedParents.includes(pid));
        await Promise.all([
          ...toAdd.map(pid => addParentChildRelation(family.id, pid, id)),
          ...toRemove.map(pid => deleteParentChildRelation(pid, id)),
        ]);
        await logActivity(family.id, user.id, 'update_person', `Updated ${form.first_name} ${form.last_name}`, 'person', id);
        toast.success('Member updated successfully!');
        navigate(`/members/${id}`);
      } else {
        const person = await createPerson(data);
        if (!person) { toast.error('Failed to add member. Please try again.'); return; }
        await Promise.all(selectedParents.map(pid => addParentChildRelation(family.id, pid, person.id)));
        await logActivity(family.id, user.id, 'add_person', `Added ${form.first_name} ${form.last_name} to the family`, 'person', person.id);
        toast.success('Family member added successfully!');
        navigate(`/members/${person.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <AppLayout><div className="p-8 text-center text-muted-foreground">Loading...</div></AppLayout>;

  const otherPersons = persons.filter(p => p.id !== id);

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" /></Button>
          <h1 className="text-2xl font-heading font-bold text-foreground">{isEdit ? 'Edit Member' : 'Add Family Member'}</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Photo */}
          <Card className="card-heritage">
            <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Profile Photo</CardTitle></CardHeader>
            <CardContent className="flex items-center gap-6 px-5 pb-5">
              <Avatar className="w-20 h-20 shrink-0">
                <AvatarImage src={photoPreview || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xl">{form.first_name?.[0]?.toUpperCase() || '?'}</AvatarFallback>
              </Avatar>
              <div className="flex gap-3">
                <label className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border cursor-pointer hover:bg-muted transition-colors text-sm">
                  <Upload className="w-4 h-4" />Upload Photo
                  <input type="file" className="hidden" accept="image/*" onChange={handlePhoto} />
                </label>
                {photoPreview && (
                  <Button type="button" variant="ghost" size="sm" className="gap-1 text-destructive hover:text-destructive"
                    onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                    <X className="w-4 h-4" />Remove
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Basic info */}
          <Card className="card-heritage">
            <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Basic Information</CardTitle></CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div><Label>First Name <span className="text-destructive">*</span></Label><Input {...field('first_name')} placeholder="First name" className="mt-1.5 px-4 h-10" required /></div>
                <div><Label>Middle Name</Label><Input {...field('middle_name')} placeholder="Middle name" className="mt-1.5 px-4 h-10" /></div>
                <div><Label>Last Name</Label><Input {...field('last_name')} placeholder="Last name" className="mt-1.5 px-4 h-10" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Gender</Label>
                  <Select value={form.gender} onValueChange={v => setForm(p => ({ ...p, gender: v as any }))}>
                    <SelectTrigger className="mt-1.5 h-10"><SelectValue placeholder="Select gender" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Date of Birth</Label><Input type="date" {...field('date_of_birth')} className="mt-1.5 px-4 h-10" /></div>
              </div>
              <div><Label>Place of Birth</Label><Input {...field('place_of_birth')} placeholder="City, Country" className="mt-1.5 px-4 h-10" /></div>
              <div><Label>Biography</Label><Textarea {...field('biography')} placeholder="A short biography..." rows={4} className="mt-1.5 px-4 py-2.5 resize-none" /></div>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card className="card-heritage">
            <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Contact & Occupation</CardTitle></CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><Label>Phone</Label><Input {...field('phone')} placeholder="+1 234 567 8900" className="mt-1.5 px-4 h-10" /></div>
                <div><Label>Email</Label><Input type="email" {...field('email')} placeholder="email@example.com" className="mt-1.5 px-4 h-10" /></div>
              </div>
              <div><Label>Address</Label><Input {...field('address')} placeholder="Street, City, Country" className="mt-1.5 px-4 h-10" /></div>
              <div><Label>Occupation</Label><Input {...field('occupation')} placeholder="Teacher, Engineer, etc." className="mt-1.5 px-4 h-10" /></div>
            </CardContent>
          </Card>

          {/* Family classification */}
          <Card className="card-heritage">
            <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Family Classification</CardTitle></CardHeader>
            <CardContent className="px-5 pb-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Family Branch</Label>
                  <Select value={form.branch_id} onValueChange={v => setForm(p => ({ ...p, branch_id: v }))}>
                    <SelectTrigger className="mt-1.5 h-10"><SelectValue placeholder="Select branch" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No branch</SelectItem>
                      {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Generation</Label><Input type="number" min={1} {...field('generation')} placeholder="e.g. 1, 2, 3..." className="mt-1.5 px-4 h-10" /></div>
              </div>
            </CardContent>
          </Card>

          {/* Parents */}
          <Card className="card-heritage">
            <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Parents (select up to 2)</CardTitle></CardHeader>
            <CardContent className="px-5 pb-5">
              {otherPersons.length === 0 ? (
                <p className="text-sm text-muted-foreground">Add other members first to assign parents.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {otherPersons.map(p => {
                    const selected = selectedParents.includes(p.id);
                    const initials = `${p.first_name?.[0] || ''}${p.last_name?.[0] || ''}`.toUpperCase();
                    return (
                      <button key={p.id} type="button"
                        onClick={() => toggleParent(p.id)}
                        className={`flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${selected ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'}`}>
                        <Avatar className="w-8 h-8 shrink-0">
                          <AvatarImage src={p.photo_url || undefined} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{p.first_name} {p.last_name}</div>
                          {p.generation && <div className="text-xs text-muted-foreground">Gen {p.generation}</div>}
                        </div>
                        {selected && <div className="w-4 h-4 rounded-full bg-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
            <Button type="submit" disabled={submitting} className="gap-2">
              <Save className="w-4 h-4" />{submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Member'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
