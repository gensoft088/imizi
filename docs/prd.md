# Requirements Document

## 1. Application Overview

**Name**: IMIZI

**Description**: IMIZI is a family management and genealogy platform that allows families to securely store, manage, and visualize information about family members, generations, relationships, marriages, children, and family photos. Each family operates within its own private, isolated family space. Family data is never shared across different families.

**Core Message**: Preserve Your Roots. Connect Your Family. Remember Your Story.

---

## 2. Users and Use Cases

**Target Users**:
- Family administrators: create and manage the family space, invite members, manage all data
- Family members: view and interact with family data within their authorized family space
- Public visitors: view the landing page and register/create a family

**Core Use Cases**:
- A user registers, creates a family, and becomes the family administrator
- An administrator invites others to join the family space
- Members add, edit, and view family members, relationships, marriages, and photos
- Members explore the interactive family tree and calculate relationships via AMASANO
- Members track important dates and browse the family photo gallery

---

## 3. Page Structure and Functional Description

### 3.1 Page Hierarchy

```
IMIZI
├── Public
│   ├── Landing Page
│   ├── Login
│   ├── Register
│   ├── Reset Password
│   └── Accept Invitation
└── Authenticated (Family Space)
    ├── Dashboard
    ├── My Family (Family Room)
    ├── Family Tree
    ├── AMASANO (Relationship Calculator)
    ├── Members
    │   └── Member Profile
    ├── Children
    ├── Marriages
    ├── Generations
    ├── Family Branches
    ├── Gallery
    ├── Important Dates
    ├── Search
    └── Settings
```

---

### 3.2 Public Pages

#### Landing Page
A professional public-facing page containing:
- IMIZI logo and navigation (Login, Create Family)
- Hero section with tagline: \"Preserve Your Roots. Connect Your Family. Remember Your Story.\"
- Short explanation of what IMIZI does
- Family tree visual illustration
- Features section
- Family photos section
- How IMIZI works (step-by-step)
- Security and privacy section
- Call-to-action (Create Family, Login)
- Footer

#### Register
- User provides: full name, email, password
- After registration, user is prompted to either Create a New Family or Accept an Invitation

#### Login
- User provides: email, password
- Redirects to the family dashboard upon success

#### Reset Password
- User provides email to receive a password reset link

#### Accept Invitation
- Invited user lands on this page via invitation link
- If not registered, they register first, then are automatically joined to the inviting family
- If already registered and logged in, they confirm joining the family

---

### 3.3 Create Family Flow

Triggered after registration (or from settings if user has no family):
- User enters: family name, family description, family photo (upload), family location, family founder/starting member name
- System creates the private family space and assigns the user as family administrator
- User is redirected to the family Dashboard

---

### 3.4 Dashboard

The main authenticated landing page for the family space:
- Statistics cards: Total Members, Generations, Children, Marriages, Family Photos, Branches
- Recently added members (with profile photos)
- Recently uploaded gallery photos
- Upcoming birthdays (within the next 30 days)
- Upcoming wedding anniversaries (within the next 30 days)
- Recent family activities feed (member added, photo uploaded, marriage recorded, etc.)

---

### 3.5 My Family (Family Room)

Displays the family's overview:
- Family name, family profile photo, family description, family location
- Summary counts: members, generations, children, marriages, branches
- Family branches list
- Recent activities
- Family photos preview (links to Gallery)
- Upcoming important dates
- Admin controls: edit family info, invite members

---

### 3.6 Members

**Member List**:
- Displays all family members with profile photo, name, generation, branch, gender
- Search and filter by: name, branch, generation, gender, date of birth
- Admin can add, edit, remove members
- All users can view member profiles

**Add/Edit Member Form**:
Fields: first name, middle name, last name, gender, date of birth, place of birth, profile photo (upload with preview), phone number, email, address, occupation, biography/description, family branch, generation, parents (select from existing members), spouse (select from existing members), children (select from existing members), important dates

**Member Profile Page**:
- Large profile photo (default avatar if none uploaded)
- Full name, gender, date of birth, place of birth
- Biography
- Contact information (phone, email, address, occupation)
- Generation
- Parents (linked to their profiles)
- Spouse (linked)
- Children (linked)
- Siblings (auto-calculated, linked)
- Family branch
- Important dates
- Family photos featuring this member
- \"View in Family Tree\" button

---

### 3.7 Children

**Add New Child** (\"+ Add New Child\" button):
- Fields: first name, middle name, last name, gender, date of birth, place of birth, photo (upload), father (select from members), mother (select from members), notes
- On save: child is added as a family member and parent-child relationships are created bidirectionally

**Children List**:
- Displays all children with photo, name, parents, date of birth

---

### 3.8 Marriages

**Add Marriage**:
- Fields: Person A (select), Person B (select), marriage date, marriage place, wedding photo (upload), additional notes
- On save: both profiles display each other as spouse

**Marriages List**:
- Displays all recorded marriages with couple names, date, place, wedding photo thumbnail

---

### 3.9 Family Tree

- Interactive visual tree displaying: grandparents, parents, children, grandchildren, great-grandchildren, siblings, spouses
- Each person card shows: profile photo, full name, date of birth, relationship label, generation
- Clicking a person opens their Member Profile
- Tree automatically updates when: a child is added, a marriage is recorded, a parent relationship changes, a new generation is created
- Usable on small screens (mobile-friendly layout/scroll)

---

### 3.10 AMASANO (Relationship Calculator)

- Dedicated page titled \"AMASANO\"
- User selects Person A and Person B from the family member list
- System calculates and displays the relationship between them
- Supported relationships: mother, father, son, daughter, brother, sister, husband, wife, grandfather, grandmother, grandchild, uncle, aunt, nephew, niece, cousin
- Example: selecting Jean and Kevin returns \"Jean is the Grandfather of Kevin\"

---

### 3.11 Generations

- Displays family members organized by generation level
- Generation is calculated automatically based on family relationships
- Generation information is shown on member profiles and family tree cards
- Users can browse members by generation

---

### 3.12 Family Branches

- Displays all defined family branches
- Users can view members belonging to each branch
- Admin can create and manage branches
- Branch is assignable when adding/editing a member

---

### 3.13 Gallery

- Displays all family photos in a responsive grid gallery
- Each photo supports: image file, title, description, date, people appearing in the photo (select from members)
- Authorized members can upload photos; categories: wedding, birthday, graduation, family meeting, celebration, historical, childhood, other memories
- Clicking a photo opens it in a larger lightbox view
- Admin can remove photos

---

### 3.14 Important Dates

- Displays all recorded important dates: birthdays, wedding anniversaries, family events, memorial dates, family meetings
- Upcoming dates are highlighted on the Dashboard and Family Room
- Admin can add, edit, remove important dates
- Fields: title, date, type, description, related members

---

### 3.15 Search

- Global family search across all members
- Search by: name, family branch, generation, gender, date of birth
- Results display: profile photo, full name, generation, branch, gender
- Clicking a result opens the member profile

---

### 3.16 Settings

**Profile Settings**: user updates their own name, email, password, profile photo

**Family Settings (Admin only)**:
- Edit family name, description, photo, location
- Invite members (by email; generates invitation link)
- Manage member permissions (admin vs. regular member)
- Remove members from the family space

---

## 4. Business Rules and Logic

### 4.1 Family Isolation
- Every family record (members, photos, dates, marriages, branches, etc.) is associated with a unique family ID
- A user belonging to Family A cannot access any data belonging to Family B
- All authenticated routes validate that the requesting user belongs to the family being accessed

### 4.2 Roles and Permissions

| Action | Admin | Member |
|---|---|---|
| View family data | Yes | Yes |
| Add/edit/remove members | Yes | No |
| Add children | Yes | No |
| Add/edit marriages | Yes | No |
| Upload gallery photos | Yes | Yes |
| Remove gallery photos | Yes | No |
| Manage important dates | Yes | No |
| Invite members | Yes | No |
| Edit family info | Yes | No |
| Manage branches | Yes | No |
| Manage permissions | Yes | No |

### 4.3 Bidirectional Relationship Creation
- When a child is added with Father = Jean and Mother = Alice:
  - Child's profile: Parents = Jean, Alice
  - Jean's profile: Children includes the child
  - Alice's profile: Children includes the child
- When a marriage is recorded between Person A and Person B:
  - Person A's profile: Spouse = Person B
  - Person B's profile: Spouse = Person A

### 4.4 Sibling Calculation
- Two members are siblings if they share at least one common parent
- Siblings are displayed automatically on each member's profile

### 4.5 Generation Calculation
- Generation 1: family founders/root members
- Each subsequent parent-child link increments the generation by 1
- Generation is recalculated when parent relationships change

### 4.6 Relationship Calculation (AMASANO)
- The system traverses the parent-child and marriage relationship graph to determine the relationship between any two members
- Example chain: Jean (Gen 1) → Patrick (Gen 2, son of Jean) → Kevin (Gen 3, son of Patrick)
  - Jean is Grandfather of Kevin
  - Kevin is Grandchild of Jean
  - Patrick is Father of Kevin
  - Kevin and Ange are Brothers (both children of Patrick and Grace)

### 4.7 Invitation Flow
- Admin enters invitee's email; system records the invitation linked to the family ID
- Invitee receives an invitation link
- If invitee has no account, they register and are automatically joined to the family
- If invitee already has an account, they confirm joining
- An invited user joins the existing family space; they do not create a new family

### 4.8 Profile Photo
- If a member has no uploaded photo, a professional default avatar is displayed everywhere (profile, family tree, gallery tags, search results)

### 4.9 Database Persistence
- Use Supabase as the persistent database
- Database entities: users, families, family_members, parent_child_relationships, marriages, generations, family_branches, gallery_photos, important_dates, invitations, permissions

---

## 5. Error and Edge Case Handling

| Scenario | Handling |
|---|---|
| User tries to access another family's data | Return authorization error; redirect to own dashboard |
| Invitation link is expired or already used | Display friendly error message |
| Duplicate marriage record (same two people) | Warn user that a marriage between these two already exists |
| Member added without parents | Member is placed at root generation or admin assigns generation manually |
| Relationship between two unrelated members | AMASANO displays \"No direct relationship found\" |
| Form submitted with missing required fields | Inline validation error messages per field |
| Photo upload fails | Display friendly error notification |
| Successful actions (add member, upload photo, etc.) | Display success notification |

---

## 6. Acceptance Criteria

1. A new user visits the landing page, clicks \"Create Family\", registers an account, and completes the Create Family flow — a private family room is created and the user is set as administrator.
2. The administrator invites a second user by email; the second user accepts the invitation and both users can access the same family dashboard.
3. The administrator adds a family member (e.g., Jean) with all required fields including a profile photo — Jean appears in the Members list and on the Family Tree.
4. The administrator adds a child (e.g., Kevin) with Father = Patrick and Mother = Grace — Kevin's profile shows Parents: Patrick, Grace; Patrick's profile shows Children: Kevin; Grace's profile shows Children: Kevin; the Family Tree updates automatically.
5. The administrator records a marriage between Patrick and Grace — both profiles display each other as Spouse.
6. A user opens the AMASANO page, selects Jean and Kevin — the system displays \"Jean is the Grandfather of Kevin\".
7. A user uploads a photo to the Gallery with title, date, and tagged members — the photo appears in the gallery grid and can be opened in a larger view.
8. A user searches for a member by name — results display the member's profile photo and basic information; clicking the result opens the full profile.
9. A user belonging to Family A attempts to access Family B's dashboard URL — access is denied and the user is redirected.
10. The application is fully usable on a mobile screen, including the Family Tree.

---

## 7. Out of Scope (Not Implemented in This Version)

- Public family profiles or any public sharing of family data
- Export of family tree (PDF, image, etc.)
- Notifications via email or push (beyond invitation emails)
- Multi-language / internationalization
- In-app messaging or chat between family members
- Social features (likes, comments on photos or profiles)
- Subscription or payment system
- Multiple family memberships for a single user account
- Third-party OAuth login (Google, Facebook, etc.)
