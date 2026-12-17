import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Eye, EyeOff, Users, TreePine, Lock, Mail } from 'lucide-react';

export default function AuthPage() {
  const { user, signIn, signUp, family, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      if (family) navigate('/dashboard');
      else navigate('/create-family');
    }
  }, [user, family, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) { toast.error(error.message || 'Login failed. Please check your credentials.'); return; }
        toast.success('Welcome back to IMIZI!');
      } else if (mode === 'register') {
        if (!agreed) { toast.error('Please accept the User Agreement and Privacy Policy.'); return; }
        if (password !== confirmPassword) { toast.error('Passwords do not match.'); return; }
        if (password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
        const { error } = await signUp(email, password, fullName);
        if (error) { toast.error(error.message || 'Registration failed. Please try again.'); return; }
        toast.success('Account created! Welcome to IMIZI.');
      } else {
        // Reset password
        const { supabase } = await import('@/db/supabase');
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/auth' });
        if (error) { toast.error(error.message); return; }
        toast.success('Password reset email sent. Check your inbox.');
        setMode('login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel - Brand */}
      <div className="hidden md:flex md:w-1/2 relative overflow-hidden" style={{ background: 'var(--gradient-hero)' }}>
        <div className="absolute inset-0 opacity-10">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-primary-foreground" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'hsl(var(--primary))' }}>
              <TreePine className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-heading font-bold text-white">IMIZI</span>
          </div>
          <div className="space-y-8">
            <div>
              <h1 className="text-4xl font-heading font-bold text-white leading-tight mb-4">
                Preserve Your Roots.
                <br />Connect Your Family.
                <br />Remember Your Story.
              </h1>
              <p className="text-lg opacity-80" style={{ color: 'hsl(var(--muted-foreground))' }}>
                A private, secure space for your family's history, relationships, and memories.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: Users, label: 'Family Members', value: '500+' },
                { icon: TreePine, label: 'Family Trees', value: '4 Gen' },
                { icon: Lock, label: 'Private & Secure', value: '100%' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="text-center p-4 rounded-lg" style={{ background: 'rgba(255,255,255,0.1)' }}>
                  <Icon className="w-6 h-6 mx-auto mb-2 opacity-80" style={{ color: 'hsl(var(--primary))' }} />
                  <div className="text-xl font-bold text-white">{value}</div>
                  <div className="text-xs opacity-70" style={{ color: 'hsl(var(--muted-foreground))' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-sm opacity-50 text-white">© 2024 IMIZI. All family data is private and secure.</div>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile logo */}
          <div className="flex md:hidden items-center gap-3 justify-center mb-8">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-primary">
              <TreePine className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-heading font-bold text-foreground">IMIZI</span>
          </div>

          <div>
            <h2 className="text-3xl font-heading font-bold text-foreground">
              {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create account' : 'Reset password'}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {mode === 'login' ? 'Sign in to your family space' : mode === 'register' ? 'Start preserving your family story' : 'We\'ll send you a reset link'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" type="text" placeholder="Your full name" value={fullName}
                  onChange={e => setFullName(e.target.value)} required className="h-11 px-4" />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" value={email}
                  onChange={e => setEmail(e.target.value)} required className="h-11 pl-10 pr-4" />
              </div>
            </div>
            {mode !== 'reset' && (
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password}
                    onChange={e => setPassword(e.target.value)} required className="h-11 pl-10 pr-12" />
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
            {mode === 'register' && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input id="confirmPassword" type="password" placeholder="••••••••" value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)} required className="h-11 px-4" />
              </div>
            )}
            {mode === 'register' && (
              <div className="flex items-start gap-3">
                <Checkbox id="agreed" checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} className="mt-0.5" />
                <Label htmlFor="agreed" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                  I agree to the{' '}
                  <span className="text-primary underline cursor-pointer">User Agreement</span>
                  {' '}and{' '}
                  <span className="text-primary underline cursor-pointer">Privacy Policy</span>
                </Label>
              </div>
            )}
            {mode === 'login' && (
              <div className="flex justify-end">
                <button type="button" className="text-sm text-primary hover:underline" onClick={() => setMode('reset')}>
                  Forgot password?
                </button>
              </div>
            )}
            <Button type="submit" className="w-full h-11 text-base" disabled={submitting}>
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Email'}
            </Button>
          </form>

          <div className="text-center text-sm">
            {mode === 'login' ? (
              <span className="text-muted-foreground">
                Don't have an account?{' '}
                <button className="text-primary font-medium hover:underline" onClick={() => setMode('register')}>Create one</button>
              </span>
            ) : (
              <span className="text-muted-foreground">
                Already have an account?{' '}
                <button className="text-primary font-medium hover:underline" onClick={() => setMode('login')}>Sign in</button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
