import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  TreePine, Users, Camera, Heart, Shield, Star,
  ArrowRight, CheckCircle, Calendar, GitBranch, Globe
} from 'lucide-react';

const features = [
  { icon: TreePine, title: 'Interactive Family Tree', desc: 'Visualize generations from great-grandparents to great-grandchildren in a beautiful interactive tree.' },
  { icon: Users, title: 'Member Management', desc: 'Add detailed profiles for every family member — photos, biographies, relationships, and more.' },
  { icon: Camera, title: 'Family Gallery', desc: 'Preserve precious memories — weddings, birthdays, graduations — in a private family album.' },
  { icon: Heart, title: 'AMASANO Relationships', desc: 'Instantly discover how any two family members are related with our smart relationship calculator.' },
  { icon: Calendar, title: 'Important Dates', desc: 'Never miss a birthday or anniversary. Track all family milestones in one place.' },
  { icon: Shield, title: 'Private & Secure', desc: 'Each family has its own private space. Your data is never shared with other families.' },
  { icon: GitBranch, title: 'Family Branches', desc: 'Organize your family into branches and explore each branch\'s unique history.' },
  { icon: Globe, title: 'Access Anywhere', desc: 'Access your family history from any device — desktop, tablet, or phone.' },
];

const steps = [
  { step: '01', title: 'Create Your Account', desc: 'Sign up with your email and create a secure account in seconds.' },
  { step: '02', title: 'Build Your Family Space', desc: 'Set up your private family room with a name, photo, and description.' },
  { step: '03', title: 'Add Family Members', desc: 'Add members with photos, bios, and their relationships to one another.' },
  { step: '04', title: 'Invite Your Family', desc: 'Send invitations to relatives so they can join your shared family space.' },
  { step: '05', title: 'Explore & Connect', desc: 'Browse the family tree, explore the gallery, and discover family connections.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background font-body overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-border bg-card/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <TreePine className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-heading font-bold text-foreground">IMIZI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild><Link to="/auth">Sign In</Link></Button>
            <Button asChild><Link to="/auth">Get Started <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-4 overflow-hidden" style={{ background: 'var(--gradient-hero)' }}>
        {/* subtle pattern */}
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <svg width="100%" height="100%"><defs><pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="white" /></pattern></defs><rect width="100%" height="100%" fill="url(#dots)" /></svg>
        </div>
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6 border"
            style={{ background: 'rgba(255,255,255,0.1)', color: 'hsl(var(--muted-foreground))', borderColor: 'rgba(255,255,255,0.15)' }}>
            <Star className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
            Your Private Family Heritage Platform
          </div>
          <h1 className="text-4xl md:text-6xl font-heading font-bold text-white leading-tight mb-6">
            Preserve Your Roots.
            <br /><span style={{ color: 'hsl(var(--primary))' }}>Connect Your Family.</span>
            <br />Remember Your Story.
          </h1>
          <p className="text-lg md:text-xl mb-10 max-w-2xl mx-auto" style={{ color: 'hsl(var(--muted-foreground))' }}>
            IMIZI is a private, secure family management platform where every family gets their own dedicated space to store histories, visualize relationships, and share memories across generations.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" className="h-12 px-8 text-base gap-2" asChild>
              <Link to="/auth">Create Your Family Space <ArrowRight className="w-5 h-5" /></Link>
            </Button>
            <Button size="lg" variant="ghost" className="h-12 px-8 text-base border border-white/30 text-white hover:bg-white/10" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
          </div>
        </div>
        {/* Floating tree visual */}
        <div className="mt-20 max-w-4xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl" style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)' }}>
            <div className="p-8">
              <div className="flex flex-col items-center gap-6">
                {/* Gen 1 */}
                <div className="flex items-center gap-8">
                  {['Jean', 'Marie'].map(name => (
                    <div key={name} className="flex flex-col items-center gap-2">
                      <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold"
                        style={{ background: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}>
                        {name[0]}
                      </div>
                      <span className="text-sm text-white font-medium">{name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.15)', color: 'hsl(var(--muted-foreground))' }}>Gen 1</span>
                    </div>
                  ))}
                </div>
                <div className="w-px h-6 bg-white/30" />
                {/* Gen 2 */}
                <div className="flex items-center gap-6">
                  {['Patrick', 'Alice', 'Eric'].map((name, i) => (
                    <div key={name} className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold"
                        style={{ background: i === 0 ? 'hsl(var(--secondary))' : 'rgba(255,255,255,0.2)', color: 'white' }}>
                        {name[0]}
                      </div>
                      <span className="text-sm text-white">{name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.1)', color: 'hsl(var(--muted-foreground))' }}>Gen 2</span>
                    </div>
                  ))}
                </div>
                <div className="w-px h-6 bg-white/30" />
                {/* Gen 3 */}
                <div className="flex items-center gap-6">
                  {['Kevin', 'Ange'].map(name => (
                    <div key={name} className="flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-base font-bold"
                        style={{ background: 'rgba(255,255,255,0.15)', color: 'white' }}>
                        {name[0]}
                      </div>
                      <span className="text-xs text-white">{name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)', color: 'hsl(var(--muted-foreground))' }}>Gen 3</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
              Everything Your Family Needs
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              A complete platform to manage, visualize, and celebrate your family's heritage.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card-heritage p-6 hover:shadow-hover transition-all duration-200 hover:-translate-y-0.5 h-full flex flex-col">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 shrink-0">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-heading font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground flex-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-4 bg-muted/40">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">How IMIZI Works</h2>
            <p className="text-lg text-muted-foreground">Get your family space set up in minutes.</p>
          </div>
          <div className="space-y-8">
            {steps.map(({ step, title, desc }, i) => (
              <div key={step} className="flex items-start gap-6 card-heritage p-6">
                <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shrink-0">
                  <span className="text-lg font-heading font-bold text-primary-foreground">{step}</span>
                </div>
                <div className="flex-1 min-w-0 pt-1">
                  <h3 className="text-lg font-heading font-semibold text-foreground mb-1">{title}</h3>
                  <p className="text-muted-foreground">{desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden md:flex items-center">
                    <CheckCircle className="w-5 h-5 text-accent shrink-0" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="card-heritage p-12">
            <Shield className="w-16 h-16 text-primary mx-auto mb-6" />
            <h2 className="text-3xl font-heading font-bold text-foreground mb-4">Your Family, Your Privacy</h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Every family on IMIZI has a completely separate, private space. Family A cannot see Family B's data. Your family's history belongs to your family alone.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              {[
                { title: 'Private Spaces', desc: 'Each family gets an isolated private room.' },
                { title: 'Role-Based Access', desc: 'Admins control who can see and edit data.' },
                { title: 'Secure Authentication', desc: 'Email-verified accounts protect your data.' },
              ].map(({ title, desc }) => (
                <div key={title} className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-accent mt-0.5 shrink-0" />
                  <div><div className="font-semibold text-foreground text-sm">{title}</div><div className="text-sm text-muted-foreground">{desc}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4" style={{ background: 'var(--gradient-hero)' }}>
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
            Start Preserving Your Family Story Today
          </h2>
          <p className="text-lg mb-10" style={{ color: 'hsl(var(--muted-foreground))' }}>
            Join families who use IMIZI to connect generations and keep their heritage alive.
          </p>
          <Button size="lg" className="h-14 px-10 text-lg gap-2" asChild>
            <Link to="/auth">Create Your Family Space <ArrowRight className="w-5 h-5" /></Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <TreePine className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-foreground">IMIZI</span>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Preserve Your Roots. Connect Your Family. Remember Your Story.
          </p>
          <p className="text-sm text-muted-foreground">© 2024 IMIZI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
