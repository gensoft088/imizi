import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { createFamily, joinFamily, uploadImage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { TreePine, Upload, X, ArrowRight } from 'lucide-react';

export default function CreateFamilyPage() {
  const { user, refreshFamily } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [founderName, setFounderName] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error('You must be logged in.'); return; }
    if (!name.trim()) { toast.error('Please enter the family name.'); return; }
    setSubmitting(true);
    try {
      let photo_url: string | undefined;
      if (photoFile) {
        const url = await uploadImage('family-photos', `${user.id}/${Date.now()}`, photoFile);
        if (url) photo_url = url;
      }
      const family = await createFamily({
        name: name.trim(),
        description: description || undefined,
        photo_url,
        location: location || undefined,
        founder_name: founderName || undefined,
        created_by: user.id,
      });
      if (!family) { toast.error('Failed to create family. Please try again.'); return; }
      // joinFamily is handled atomically inside createFamily (RPC), so just refresh
      await refreshFamily();
      toast.success(`${name} family created successfully!`);
      navigate('/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--gradient-background)' }}>
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-4">
            <TreePine className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-foreground mb-2">Create Your Family Space</h1>
          <p className="text-muted-foreground">Start preserving your family's history and connections</p>
        </div>

        <div className="card-heritage p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Family Photo */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                {photoPreview ? (
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-primary">
                    <img src={photoPreview} alt="Family" className="w-full h-full object-cover" />
                    <button type="button" className="absolute top-1 right-1 w-5 h-5 bg-destructive rounded-full flex items-center justify-center"
                      onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ) : (
                  <label className="w-24 h-24 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-muted transition-colors">
                    <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                    <span className="text-xs text-muted-foreground">Photo</span>
                    <input type="file" className="hidden" accept="image/*" onChange={handlePhoto} />
                  </label>
                )}
              </div>
              <span className="text-sm text-muted-foreground">Optional family cover photo</span>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Family Name <span className="text-destructive">*</span></Label>
              <Input id="name" placeholder="e.g. Mugisha Family" value={name} onChange={e => setName(e.target.value)} required className="h-11 px-4" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Family Description</Label>
              <Textarea id="description" placeholder="A brief description of your family..." value={description}
                onChange={e => setDescription(e.target.value)} rows={3} className="px-4 py-3 resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Family Location</Label>
                <Input id="location" placeholder="City, Country" value={location} onChange={e => setLocation(e.target.value)} className="h-11 px-4" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="founder">Founding Member</Label>
                <Input id="founder" placeholder="Founder's name" value={founderName} onChange={e => setFounderName(e.target.value)} className="h-11 px-4" />
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-base gap-2" disabled={submitting}>
              {submitting ? 'Creating Family Space...' : <>Create Family Space <ArrowRight className="w-4 h-4" /></>}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
