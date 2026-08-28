import React from 'react';
import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import CreateFamilyPage from './pages/CreateFamilyPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import DashboardPage from './pages/DashboardPage';
import FamilyRoomPage from './pages/FamilyRoomPage';
import FamilyTreePage from './pages/FamilyTreePage';
import AmasanoPage from './pages/AmasanoPage';
import MembersPage from './pages/MembersPage';
import MemberProfilePage from './pages/MemberProfilePage';
import MemberFormPage from './pages/MemberFormPage';
import ChildrenPage from './pages/ChildrenPage';
import MarriagesPage from './pages/MarriagesPage';
import GenerationsPage from './pages/GenerationsPage';
import BranchesPage from './pages/BranchesPage';
import GalleryPage from './pages/GalleryPage';
import ImportantDatesPage from './pages/ImportantDatesPage';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/SettingsPage';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  public?: boolean;
}

export const routes: RouteConfig[] = [
  // Public
  { name: 'Home', path: '/', element: <LandingPage />, public: true },
  { name: 'Auth', path: '/auth', element: <AuthPage />, public: true },
  { name: 'Create Family', path: '/create-family', element: <CreateFamilyPage /> },
  { name: 'Accept Invite', path: '/invite/:token', element: <AcceptInvitePage />, public: true },
  // Protected app routes
  { name: 'Dashboard', path: '/dashboard', element: <DashboardPage /> },
  { name: 'My Family', path: '/family', element: <FamilyRoomPage /> },
  { name: 'Family Tree', path: '/tree', element: <FamilyTreePage /> },
  { name: 'AMASANO', path: '/amasano', element: <AmasanoPage /> },
  { name: 'Members', path: '/members', element: <MembersPage /> },
  { name: 'Add Member', path: '/members/add', element: <MemberFormPage /> },
  { name: 'Edit Member', path: '/members/:id/edit', element: <MemberFormPage /> },
  { name: 'Member Profile', path: '/members/:id', element: <MemberProfilePage /> },
  { name: 'Children', path: '/children', element: <ChildrenPage /> },
  { name: 'Marriages', path: '/marriages', element: <MarriagesPage /> },
  { name: 'Generations', path: '/generations', element: <GenerationsPage /> },
  { name: 'Branches', path: '/branches', element: <BranchesPage /> },
  { name: 'Gallery', path: '/gallery', element: <GalleryPage /> },
  { name: 'Important Dates', path: '/dates', element: <ImportantDatesPage /> },
  { name: 'Search', path: '/search', element: <SearchPage /> },
  { name: 'Settings', path: '/settings', element: <SettingsPage /> },
];
