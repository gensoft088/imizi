import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getPersons, getAllRelations, getMarriages } from '@/lib/api';
import type { FamilyPerson, ParentChildRelation, Marriage } from '@/types/types';
import { ZoomIn, ZoomOut, RotateCcw, TreePine, Users } from 'lucide-react';

interface TreeNode {
  person: FamilyPerson;
  children: TreeNode[];
  spouses: FamilyPerson[];
  x: number;
  y: number;
  width: number;
}

const NODE_W = 140;
const NODE_H = 90;
const H_GAP = 20;
const V_GAP = 80;

function buildTree(persons: FamilyPerson[], relations: ParentChildRelation[], marriages: Marriage[]): TreeNode[] {
  // Find root persons (those who have no parents in the relations list)
  const hasParent = new Set(relations.map(r => r.child_id));
  const roots = persons.filter(p => !hasParent.has(p.id));
  if (roots.length === 0 && persons.length > 0) return [];

  const marriageMap = new Map<string, FamilyPerson[]>();
  for (const m of marriages) {
    const pa = persons.find(p => p.id === m.person_a_id);
    const pb = persons.find(p => p.id === m.person_b_id);
    if (pa && pb) {
      if (!marriageMap.has(pa.id)) marriageMap.set(pa.id, []);
      if (!marriageMap.has(pb.id)) marriageMap.set(pb.id, []);
      marriageMap.get(pa.id)!.push(pb);
      marriageMap.get(pb.id)!.push(pa);
    }
  }

  const visited = new Set<string>();

  function buildNode(person: FamilyPerson): TreeNode {
    visited.add(person.id);
    const childIds = relations.filter(r => r.parent_id === person.id).map(r => r.child_id);
    const children = childIds
      .map(cid => persons.find(p => p.id === cid))
      .filter((p): p is FamilyPerson => !!p && !visited.has(p.id))
      .map(p => buildNode(p));
    const spouses = (marriageMap.get(person.id) || []);
    return { person, children, spouses, x: 0, y: 0, width: 0 };
  }

  return roots.map(r => buildNode(r));
}

function calcLayout(nodes: TreeNode[], startX = 0, depth = 0): number {
  let x = startX;
  for (const node of nodes) {
    node.y = depth * (NODE_H + V_GAP);
    if (node.children.length === 0) {
      node.x = x;
      node.width = NODE_W;
      x += NODE_W + H_GAP;
    } else {
      const startChild = x;
      x = calcLayout(node.children, x, depth + 1);
      const childrenW = x - startChild;
      node.x = startChild + (childrenW - NODE_W) / 2;
      node.width = childrenW;
    }
  }
  return x;
}

function PersonNode({ node, highlight, onClick }: { node: TreeNode; highlight: boolean; onClick: () => void }) {
  const { person } = node;
  const initials = `${person.first_name?.[0] || ''}${person.last_name?.[0] || ''}`.toUpperCase();
  return (
    <g transform={`translate(${node.x},${node.y})`} onClick={onClick} style={{ cursor: 'pointer' }}>
      <rect x={0} y={0} width={NODE_W} height={NODE_H} rx={10}
        fill={highlight ? 'hsl(var(--primary))' : 'hsl(var(--card))'}
        stroke={highlight ? 'hsl(var(--primary))' : 'hsl(var(--border))'}
        strokeWidth={highlight ? 2 : 1}
        filter="url(#shadow)"
      />
      {/* avatar circle */}
      <clipPath id={`clip-${person.id}`}>
        <circle cx={28} cy={30} r={18} />
      </clipPath>
      {person.photo_url ? (
        <image href={person.photo_url} x={10} y={12} width={36} height={36} clipPath={`url(#clip-${person.id})`} />
      ) : (
        <>
          <circle cx={28} cy={30} r={18} fill={`hsl(var(--${highlight ? 'primary-foreground' : 'muted'}))`} opacity={0.3} />
          <text x={28} y={35} textAnchor="middle" fontSize={14} fontWeight="bold"
            fill={highlight ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))'}>
            {initials || '?'}
          </text>
        </>
      )}
      {/* name */}
      <text x={52} y={24} fontSize={11} fontWeight="600"
        fill={highlight ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))'}
        style={{ fontFamily: 'Playfair Display, serif' }}>
        {person.first_name}
      </text>
      <text x={52} y={37} fontSize={10}
        fill={highlight ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))'}
        opacity={0.85}>
        {person.last_name || ''}
      </text>
      {person.generation && (
        <rect x={52} y={44} width={42} height={14} rx={4}
          fill={highlight ? 'rgba(255,255,255,0.2)' : 'hsl(var(--primary))'} opacity={highlight ? 1 : 0.15} />
      )}
      {person.generation && (
        <text x={73} y={54} textAnchor="middle" fontSize={9}
          fill={highlight ? 'hsl(var(--primary-foreground))' : 'hsl(var(--primary))'} fontWeight="600">
          Gen {person.generation}
        </text>
      )}
      {person.date_of_birth && (
        <text x={8} y={82} fontSize={8.5} fill={highlight ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))'} opacity={0.8}>
          b. {person.date_of_birth.slice(0, 4)}
        </text>
      )}
    </g>
  );
}

function renderConnections(nodes: TreeNode[], svgLines: React.ReactNode[]): void {
  for (const node of nodes) {
    const parentCx = node.x + NODE_W / 2;
    const parentBottom = node.y + NODE_H;
    for (const child of node.children) {
      const childCx = child.x + NODE_W / 2;
      const childTop = child.y;
      const mid = parentBottom + V_GAP / 2;
      svgLines.push(
        <path key={`${node.person.id}-${child.person.id}`}
          d={`M${parentCx},${parentBottom} L${parentCx},${mid} L${childCx},${mid} L${childCx},${childTop}`}
          fill="none" stroke="hsl(var(--border))" strokeWidth={1.5} strokeDasharray="none" />
      );
      renderConnections([child], svgLines);
    }
  }
}

function flattenNodes(nodes: TreeNode[]): TreeNode[] {
  const result: TreeNode[] = [];
  function walk(ns: TreeNode[]) {
    for (const n of ns) {
      result.push(n);
      walk(n.children);
    }
  }
  walk(nodes);
  return result;
}

export default function FamilyTreePage() {
  const { family } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const focusPerson = searchParams.get('person');
  const [persons, setPersons] = useState<FamilyPerson[]>([]);
  const [relations, setRelations] = useState<ParentChildRelation[]>([]);
  const [marriages, setMarriages] = useState<Marriage[]>([]);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(0.85);
  const [translate, setTranslate] = useState({ x: 40, y: 40 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const [ps, rs, ms] = await Promise.all([getPersons(family.id), getAllRelations(family.id), getMarriages(family.id)]);
      setPersons(ps);
      setRelations(rs);
      setMarriages(ms);
      setLoading(false);
    };
    load();
  }, [family?.id]);

  const roots = buildTree(persons, relations, marriages);
  calcLayout(roots, 40, 0);
  const allNodes = flattenNodes(roots);

  // Calculate SVG bounds
  let maxX = 200, maxY = 200;
  for (const n of allNodes) {
    if (n.x + NODE_W > maxX) maxX = n.x + NODE_W;
    if (n.y + NODE_H > maxY) maxY = n.y + NODE_H;
  }

  const svgLines: React.ReactNode[] = [];
  renderConnections(roots, svgLines);

  // Spouse connections (dashed lines between spouses)
  const drawnSpouses = new Set<string>();
  for (const node of allNodes) {
    for (const spouse of node.spouses) {
      const key = [node.person.id, spouse.id].sort().join('-');
      if (drawnSpouses.has(key)) continue;
      drawnSpouses.add(key);
      const spouseNode = allNodes.find(n => n.person.id === spouse.id);
      if (spouseNode) {
        const ax = node.x + NODE_W / 2, ay = node.y + NODE_H / 2;
        const bx = spouseNode.x + NODE_W / 2, by = spouseNode.y + NODE_H / 2;
        svgLines.push(
          <line key={`spouse-${key}`} x1={ax} y1={ay} x2={bx} y2={by}
            stroke="hsl(var(--destructive))" strokeWidth={1} strokeDasharray="5,3" opacity={0.5} />
        );
      }
    }
  }

  // Mouse drag handlers
  const onMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX - translate.x, y: e.clientY - translate.y });
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setTranslate({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const onMouseUp = () => setDragging(false);
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setScale(s => Math.min(2, Math.max(0.3, s - e.deltaY * 0.001)));
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-3.5rem)] md:h-screen">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0">
          <div>
            <h1 className="text-lg font-heading font-bold text-foreground">Family Tree</h1>
            <p className="text-xs text-muted-foreground">{persons.length} members · drag to pan · scroll to zoom</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setScale(s => Math.min(2, s + 0.1))}><ZoomIn className="w-4 h-4" /></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setScale(s => Math.max(0.3, s - 0.1))}><ZoomOut className="w-4 h-4" /></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => { setScale(0.85); setTranslate({ x: 40, y: 40 }); }}><RotateCcw className="w-4 h-4" /></Button>
            <Badge variant="secondary" className="text-xs">{Math.round(scale * 100)}%</Badge>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-4 py-2 border-b border-border bg-muted/30 text-xs text-muted-foreground shrink-0 overflow-x-auto whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 bg-border" />
            <span>Parent-Child</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-0.5 border-t border-destructive border-dashed" />
            <span>Married</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-primary" />
            <span>Selected</span>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-hidden bg-muted/20 relative" style={{ cursor: dragging ? 'grabbing' : 'grab' }}>
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center space-y-3">
                <TreePine className="w-10 h-10 text-primary/40 mx-auto animate-pulse" />
                <p className="text-muted-foreground text-sm">Loading family tree...</p>
              </div>
            </div>
          ) : persons.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center space-y-4">
                <Users className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                <h3 className="font-heading font-semibold text-foreground">No members yet</h3>
                <p className="text-muted-foreground text-sm">Add family members to see the tree.</p>
                <Button onClick={() => navigate('/members/add')}>Add First Member</Button>
              </div>
            </div>
          ) : (
            <svg ref={svgRef} width="100%" height="100%"
              onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp} onWheel={onWheel}>
              <defs>
                <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx={0} dy={2} stdDeviation={3} floodOpacity={0.1} />
                </filter>
              </defs>
              <g transform={`translate(${translate.x},${translate.y}) scale(${scale})`}>
                {svgLines}
                {allNodes.map(node => (
                  <PersonNode key={node.person.id} node={node}
                    highlight={node.person.id === focusPerson}
                    onClick={() => navigate(`/members/${node.person.id}`)} />
                ))}
              </g>
            </svg>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
