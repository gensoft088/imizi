import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getGalleryPhotos, createGalleryPhoto, deleteGalleryPhoto, getPersons, uploadImage, logActivity } from '@/lib/api';
import type { GalleryPhoto, FamilyPerson } from '@/types/types';
import { Image, Plus, X, Upload, Trash2, ZoomIn, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const CATEGORIES = ['wedding', 'birthday', 'graduation', 'family_meeting', 'celebration', 'historical', 'childhood', 'other'];

export default function GalleryPage() {
  const { family, user, familyRole } = useAuth();
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [open, setOpen] = useState(false);
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null);
  const [form, setForm] = useState({ title: '', description: '', photo_date: '', category: 'other' });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const isAdmin = familyRole === 'admin';

  const load = useCallback(async () => {
    if (!family?.id) return;
    const [ph, ps] = await Promise.all([getGalleryPhotos(family.id), getPersons(family.id)]);
    setPhotos(ph);
    setPersons(ps);
    setLoading(false);
  }, [family?.id]);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !user || !file) { toast.error('Please select a photo.'); return; }
    setSubmitting(true);
    try {
      const url = await uploadImage('gallery', `${family.id}/${Date.now()}`, file);
      if (!url) { toast.error('Photo upload failed.'); return; }
      const photo = await createGalleryPhoto({
        family_id: family.id, photo_url: url, title: form.title || undefined,
        description: form.description || undefined, photo_date: form.photo_date || undefined,
        category: form.category as any, uploaded_by: user.id,
      }, selectedTags);
      if (photo) {
        await logActivity(family.id, user.id, 'upload_photo', `Uploaded photo: ${form.title || 'untitled'}`);
        toast.success('Photo added to gallery!');
        setOpen(false);
        setForm({ title: '', description: '', photo_date: '', category: 'other' });
        setSelectedTags([]); setFile(null); setPreview(null);
        await load();
      } else { toast.error('Failed to save photo.'); }
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string) => {
    const ok = await deleteGalleryPhoto(id);
    if (ok) { setPhotos(prev => prev.filter(p => p.id !== id)); toast.success('Photo removed from gallery.'); }
    else toast.error('Failed to delete photo.');
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Family Gallery</h1>
            <p className="text-muted-foreground text-sm mt-1">{photos.length} photo{photos.length !== 1 ? 's' : ''}</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shrink-0"><Plus className="w-4 h-4" />Add Photo</Button>
            </DialogTrigger>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
              <DialogHeader><DialogTitle className="font-heading">Add to Gallery</DialogTitle></DialogHeader>
              <form onSubmit={handleUpload} className="space-y-4 pt-2">
                <label className={`block border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors ${preview ? 'border-primary' : 'border-border hover:border-primary'}`}>
                  {preview
                    ? <img src={preview} alt="" className="w-full max-h-48 object-contain rounded-lg" />
                    : <div className="flex flex-col items-center gap-2 py-6">
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Click to select a photo</span>
                    </div>}
                  <input type="file" className="hidden" accept="image/*" onChange={e => {
                    const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); }
                  }} required />
                </label>
                <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Photo title..." className="mt-1.5 px-4 h-9" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                      <SelectTrigger className="mt-1.5 h-9 capitalize"><SelectValue /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace('_', ' ')}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Date</Label><Input type="date" value={form.photo_date} onChange={e => setForm(p => ({ ...p, photo_date: e.target.value }))} className="mt-1.5 px-3 h-9" /></div>
                </div>
                <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} className="mt-1.5 px-4 py-2 resize-none" /></div>
                {persons.length > 0 && (
                  <div>
                    <Label className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" />Tag Family Members</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {persons.map(p => (
                        <button key={p.id} type="button"
                          onClick={() => setSelectedTags(prev => prev.includes(p.id) ? prev.filter(x => x !== p.id) : [...prev, p.id])}
                          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${selectedTags.includes(p.id) ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent text-muted-foreground border-border hover:border-primary'}`}>
                          {p.first_name} {p.last_name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-3 justify-end pt-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={submitting || !file}>{submitting ? 'Uploading...' : 'Add to Gallery'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...Array(8)].map((_, i) => <div key={i} className="aspect-square bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center py-20">
            <Image className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No photos yet</h3>
            <p className="text-muted-foreground mb-6">Start building your family's visual history.</p>
            <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Add First Photo</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {photos.map(photo => (
              <div key={photo.id} className="group relative aspect-square rounded-xl overflow-hidden bg-muted cursor-pointer"
                onClick={() => setLightbox(photo)}>
                <img src={photo.photo_url} alt={photo.title || ''} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Badge variant="secondary" className="text-xs capitalize">{photo.category?.replace('_', ' ')}</Badge>
                </div>
                {isAdmin && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild onClick={e => e.stopPropagation()}>
                      <button className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-destructive">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg" onClick={e => e.stopPropagation()}>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove this photo?</AlertDialogTitle>
                        <AlertDialogDescription>This will permanently remove the photo from the gallery.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDelete(photo.id)}>Remove</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Lightbox */}
        {lightbox && (
          <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
            <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20">
              <X className="w-5 h-5" />
            </button>
            <div className="max-w-4xl w-full" onClick={e => e.stopPropagation()}>
              <img src={lightbox.photo_url} alt={lightbox.title || ''} className="w-full max-h-[70vh] object-contain rounded-xl" />
              <div className="mt-4 text-white space-y-2">
                {lightbox.title && <h3 className="text-lg font-heading font-semibold">{lightbox.title}</h3>}
                <div className="flex flex-wrap items-center gap-3 text-sm text-white/70">
                  <Badge variant="secondary" className="capitalize">{lightbox.category?.replace('_', ' ')}</Badge>
                  {lightbox.photo_date && <span>{format(new Date(lightbox.photo_date + 'T00:00:00'), 'MMMM d, yyyy')}</span>}
                </div>
                {lightbox.description && <p className="text-white/70 text-sm">{lightbox.description}</p>}
                {Array.isArray((lightbox as any).photo_tags) && (lightbox as any).photo_tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-xs text-white/50">Tagged:</span>
                    {(lightbox as any).photo_tags.map((t: any) => (
                      <Badge key={t.person_id} variant="outline" className="text-xs text-white border-white/30">
                        {t.family_persons?.first_name} {t.family_persons?.last_name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
