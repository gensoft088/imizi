export type UserRole = 'user' | 'admin';
export type GenderType = 'male' | 'female' | 'other';
export type FamilyRole = 'admin' | 'member';
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type DateType = 'birthday' | 'anniversary' | 'event' | 'memorial' | 'meeting' | 'other';
export type PhotoCategory = 'wedding' | 'birthday' | 'graduation' | 'family_meeting' | 'celebration' | 'historical' | 'childhood' | 'other';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Family {
  id: string;
  name: string;
  description: string | null;
  photo_url: string | null;
  location: string | null;
  founder_name: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMemberAuth {
  id: string;
  family_id: string;
  user_id: string;
  role: FamilyRole;
  joined_at: string;
  profiles?: Profile;
}

export interface FamilyBranch {
  id: string;
  family_id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface FamilyPerson {
  id: string;
  family_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string | null;
  gender: GenderType | null;
  date_of_birth: string | null;
  place_of_birth: string | null;
  photo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  occupation: string | null;
  biography: string | null;
  branch_id: string | null;
  generation: number | null;
  linked_user_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  // Joined
  family_branches?: FamilyBranch | null;
}

export interface ParentChildRelation {
  id: string;
  family_id: string;
  parent_id: string;
  child_id: string;
  relation_type: string;
  created_at: string;
}

export interface Marriage {
  id: string;
  family_id: string;
  person_a_id: string;
  person_b_id: string;
  marriage_date: string | null;
  marriage_place: string | null;
  photo_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  person_a?: FamilyPerson;
  person_b?: FamilyPerson;
}

export interface GalleryPhoto {
  id: string;
  family_id: string;
  photo_url: string;
  title: string | null;
  description: string | null;
  photo_date: string | null;
  category: PhotoCategory;
  uploaded_by: string;
  created_at: string;
  photo_tags?: { person_id: string; family_persons?: FamilyPerson }[];
}

export interface ImportantDate {
  id: string;
  family_id: string;
  title: string;
  date_value: string;
  date_type: DateType;
  description: string | null;
  related_person_id: string | null;
  is_recurring: boolean;
  created_by: string;
  created_at: string;
  family_persons?: FamilyPerson | null;
}

export interface Invitation {
  id: string;
  family_id: string;
  invited_by: string;
  email: string;
  token: string;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
  families?: Family;
}

export interface ActivityLog {
  id: string;
  family_id: string;
  user_id: string | null;
  action: string;
  description: string | null;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface PersonWithRelations extends FamilyPerson {
  parents?: FamilyPerson[];
  children?: FamilyPerson[];
  spouses?: FamilyPerson[];
  siblings?: FamilyPerson[];
}
