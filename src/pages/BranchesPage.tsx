import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getPersons, getBranches, createBranch, deleteBranch } from '@/lib/api';
import type { FamilyPerson, FamilyBranch } from '@/types/types';
import { GitBranch, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';

export default function BranchesPage() {
  const { family, user, familyRole } = useAuth();
  const navigate = useNavigate();
  const [branches, setBranches] = useState<FamilyBranch[]>([]);
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = familyRole === 'admin';

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const [bs, ps] = await Promise.all([getBranches(family.id), getPersons(family.id)]);
      setBranches(bs);
      setPersons(ps);
    };
    load();
  }, [family?.id]);

  const getMembers = (branchId: string) => persons.filter(p => p.branch_id === branchId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !name.trim()) { toast.error('Please enter a branch name.'); return; }
    setSubmitting(true);
    const branch = await createBranch(family.id, name.trim(), desc || undefined);
    if (branch) {
      setBranches(prev => [...prev, branch]);
      setName(''); setDesc(''); setOpen(false);
      toast.success(`${name} branch created!`);
    } else { toast.error('Failed to create branch.'); }
    setSubmitting(false);
  };

  const handleDelete = async (id: string, branchName: string) => {
    const ok = await deleteBranch(id);
    if (ok) { setBranches(prev => prev.filter(b => b.id !== id)); toast.success(`${branchName} branch removed.`); }
    else toast.error('Failed to delete branch.');
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">Family Branches</h1>
            <p className="text-muted-foreground text-sm mt-1">{branches.length} branch{branches.length !== 1 ? 'es' : ''}</p>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 shrink-0"><Plus className="w-4 h-4" />New Branch</Button>
              </DialogTrigger>
              <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
                <DialogHeader><DialogTitle className="font-heading">Create Family Branch</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div><Label>Branch Name *</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Northern Branch" required className="mt-1.5 px-4 h-10" /></div>
                  <div><Label>Description</Label><Textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Brief description of this branch..." rows={3} className="mt-1.5 px-4 py-2.5 resize-none" /></div>
                  <div className="flex gap-3 justify-end">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={submitting}>{submitting ? 'Creating...' : 'Create Branch'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {branches.length === 0 ? (
          <div className="text-center py-20">
            <GitBranch className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-heading font-semibold text-foreground mb-2">No branches yet</h3>
            <p className="text-muted-foreground mb-6">Create branches to organize your family into distinct lines.</p>
            {isAdmin && <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Create First Branch</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {branches.map(branch => {
              const members = getMembers(branch.id);
              return (
                <Card key={branch.id} className="card-heritage h-full flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <GitBranch className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-heading truncate">{branch.name}</CardTitle>
                        <div className="flex items-center gap-1 mt-1">
                          <Users className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{members.length} member{members.length !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                      {isAdmin && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete {branch.name}?</AlertDialogTitle>
                              <AlertDialogDescription>Members in this branch will have their branch removed but won't be deleted.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDelete(branch.id, branch.name)}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-5 flex-1 flex flex-col">
                    {branch.description && <p className="text-sm text-muted-foreground mb-4">{branch.description}</p>}
                    {members.length > 0 ? (
                      <div className="space-y-2 flex-1">
                        {members.slice(0, 5).map(m => {
                          const initials = `${m.first_name?.[0] || ''}${m.last_name?.[0] || ''}`.toUpperCase();
                          return (
                            <div key={m.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                              onClick={() => navigate(`/members/${m.id}`)}>
                              <Avatar className="w-8 h-8 shrink-0">
                                <AvatarImage src={m.photo_url || undefined} />
                                <AvatarFallback className="bg-primary/10 text-primary text-xs">{initials}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium truncate">{m.first_name} {m.last_name}</div>
                                {m.generation && <div className="text-xs text-muted-foreground">Gen {m.generation}</div>}
                              </div>
                              {m.gender && <Badge variant="outline" className="text-xs capitalize shrink-0">{m.gender}</Badge>}
                            </div>
                          );
                        })}
                        {members.length > 5 && (
                          <p className="text-xs text-muted-foreground pt-1">+{members.length - 5} more members</p>
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-center py-4">
                        <p className="text-sm text-muted-foreground">No members in this branch yet.</p>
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
