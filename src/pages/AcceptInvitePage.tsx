import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getInvitationByToken, acceptInvitation } from '@/lib/api';
import type { Invitation } from '@/types/types';
import { TreePine, CheckCircle, XCircle, LogIn } from 'lucide-react';
import { toast } from 'sonner';

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user, refreshProfile, refreshFamily } = useAuth();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'accepting' | 'done'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) { setStatus('invalid'); setError('Invalid invitation link.'); return; }
    getInvitationByToken(token).then(inv => {
      if (!inv) { setStatus('invalid'); setError('Invitation not found or already used.'); return; }
      if (inv.status !== 'pending') { setStatus('invalid'); setError(`This invitation has already been ${inv.status}.`); return; }
      setInvitation(inv);
      setStatus('valid');
    });
  }, [token]);

  const handleAccept = async () => {
    if (!invitation || !user) return;
    setStatus('accepting');
    const ok = await acceptInvitation(invitation.id, invitation.family_id, user.id);
    if (ok) {
      await refreshProfile();
      await refreshFamily();
      setStatus('done');
      toast.success('Welcome to the family!');
      setTimeout(() => navigate('/dashboard'), 2000);
    } else {
      setError('Failed to accept invitation. Please try again.');
      setStatus('valid');
      toast.error('Failed to accept invitation.');
    }
  };

  return (
    <div className="min-h-screen parchment-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <TreePine className="w-8 h-8 text-primary" />
            <span className="text-2xl font-heading font-bold text-foreground">IMIZI</span>
          </div>
        </div>

        <Card className="card-heritage shadow-hover">
          <CardContent className="p-8 text-center">
            {status === 'loading' && (
              <div className="space-y-4 py-8">
                <TreePine className="w-12 h-12 text-primary/30 mx-auto animate-pulse" />
                <p className="text-muted-foreground">Verifying invitation...</p>
              </div>
            )}

            {status === 'valid' && invitation && (
              <div className="space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                  <TreePine className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-heading font-bold text-foreground mb-2">You're Invited!</h1>
                  <p className="text-muted-foreground">
                    You've been invited to join a family space on IMIZI.
                  </p>
                </div>
                {!user ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">Please log in or create an account to accept this invitation.</p>
                    <Button className="w-full gap-2" onClick={() => navigate(`/auth?redirect=/invite/${token}`)}>
                      <LogIn className="w-4 h-4" />Log In / Sign Up
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-muted/50 text-sm text-muted-foreground">
                      Accepting as <span className="font-medium text-foreground">{user.email}</span>
                    </div>
                    <Button className="w-full" onClick={handleAccept}>Accept Invitation</Button>
                    <Button variant="outline" className="w-full" onClick={() => navigate('/dashboard')}>Maybe Later</Button>
                  </div>
                )}
              </div>
            )}

            {status === 'accepting' && (
              <div className="space-y-4 py-8">
                <TreePine className="w-12 h-12 text-primary/40 mx-auto animate-pulse" />
                <p className="text-muted-foreground">Joining the family...</p>
              </div>
            )}

            {status === 'done' && (
              <div className="space-y-4 py-4">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
                <h2 className="text-xl font-heading font-bold text-foreground">Welcome to the Family!</h2>
                <p className="text-muted-foreground text-sm">Redirecting you to the family dashboard...</p>
              </div>
            )}

            {status === 'invalid' && (
              <div className="space-y-4 py-4">
                <XCircle className="w-16 h-16 text-destructive mx-auto" />
                <h2 className="text-xl font-heading font-bold text-foreground">Invalid Invitation</h2>
                <p className="text-muted-foreground text-sm">{error}</p>
                <Button onClick={() => navigate('/')} className="w-full">Go Home</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
