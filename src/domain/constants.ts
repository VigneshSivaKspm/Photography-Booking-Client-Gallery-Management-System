export const BRANDING = {
  productName: 'LEO Photography Booking & Client Gallery Management System',
  shortName: 'LEO Studio CRM',
  companyName: 'Legendary One',
  companyUrl: 'https://www.legendaryone.in/',
  companyTagline: 'Where Innovation Meets Excellence',
  productTagline: 'Every Frame. Every Client. Perfectly Managed.',
  logoLocal: '/logo.png',
  logoFallback: 'https://www.legendaryone.in/logo.png',
  version: '1.0.0',
  demoNotice: 'Demonstration environment — fictional clients, photography projects, galleries and transactions.',
} as const;

export const ROLES = [
  'Super Administrator',
  'Studio Owner',
  'Studio Manager',
  'Booking Executive',
  'Photographer',
  'Cinematographer',
  'Editing Manager',
  'Photo Editor',
  'Video Editor',
  'Album Designer',
  'Equipment Manager',
  'Client Relationship Executive',
  'Accountant',
  'Demonstration Client',
] as const;

export type UserRole = (typeof ROLES)[number];

export const PERMISSION_ACTIONS = [
  'view',
  'create',
  'edit',
  'archive',
  'restore',
  'assign',
  'approve',
  'export',
  'manageSettings',
] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  'Super Administrator': [...PERMISSION_ACTIONS],
  'Studio Owner': [...PERMISSION_ACTIONS],
  'Studio Manager': ['view', 'create', 'edit', 'archive', 'restore', 'assign', 'approve', 'export'],
  'Booking Executive': ['view', 'create', 'edit', 'export'],
  Photographer: ['view', 'create', 'edit'],
  Cinematographer: ['view', 'create', 'edit'],
  'Editing Manager': ['view', 'create', 'edit', 'assign', 'approve', 'export'],
  'Photo Editor': ['view', 'edit'],
  'Video Editor': ['view', 'edit'],
  'Album Designer': ['view', 'create', 'edit', 'export'],
  'Equipment Manager': ['view', 'create', 'edit', 'assign', 'export'],
  'Client Relationship Executive': ['view', 'create', 'edit', 'export'],
  Accountant: ['view', 'create', 'edit', 'approve', 'export'],
  'Demonstration Client': ['view'],
};

export const PHOTOGRAPHY_CATEGORIES = [
  'Wedding',
  'Engagement',
  'Pre-wedding',
  'Portrait',
  'Family',
  'Maternity',
  'Baby Photography',
  'Corporate Event',
  'Product Photography',
  'Fashion',
  'Commercial Campaign',
  'Architectural Photography',
  'Food Photography',
  'Outdoor Lifestyle',
] as const;

export type PhotographyCategory = (typeof PHOTOGRAPHY_CATEGORIES)[number];

export const LEAD_SOURCES = [
  'Client Referral',
  'Walk-in',
  'Website Enquiry — Demo',
  'Instagram Enquiry — Demo',
  'Phone Enquiry — Demo',
  'WhatsApp Enquiry — Demo',
  'Wedding Planner Referral',
  'Corporate Enquiry',
] as const;

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Consultation Scheduled',
  'Quotation Preparing',
  'Quotation Shared — Demo',
  'Negotiation',
  'Confirmed',
  'Lost',
  'Closed',
] as const;

export const PIPELINE_STAGES = [
  'New Enquiry',
  'Consultation',
  'Requirements Collected',
  'Quotation Preparing',
  'Quotation Shared — Demo',
  'Negotiation',
  'Booking Confirmed',
  'Lost',
] as const;

export const EDITING_STAGES = [
  'Media Import Pending',
  'Imported',
  'Culling',
  'Editing Assigned',
  'Editing in Progress',
  'Retouching',
  'Internal Review',
  'Revision Required',
  'Approved for Demo Gallery',
  'Gallery Ready',
  'Delivered',
] as const;

export const PROJECT_STATUSES = [
  'Planned',
  'Shoot Scheduled',
  'Shooting',
  'Media Import Pending',
  'Post-production',
  'Client Review',
  'Final Production',
  'Delivery Pending',
  'Completed',
  'Financial Closure Pending',
  'Archived',
] as const;

export const GALLERY_STATUSES = [
  'Draft',
  'Internal Review',
  'Ready for Client Preview',
  'Selection Open — Demo',
  'Selection Submitted — Demo',
  'Approved — Demo',
  'Delivery Recorded',
  'Archived',
] as const;

export const GALLERY_LAYOUTS = [
  'Editorial Masonry',
  'Clean Grid',
  'Full-width Featured Image',
  'Collection-based Gallery',
  'Compact Thumbnail Grid',
] as const;

export const PAYMENT_METHODS = [
  'Cash — Demo',
  'UPI — Simulated',
  'Card — Simulated',
  'Bank Transfer — Simulated',
  'Client Advance',
] as const;

export const EQUIPMENT_CATEGORIES = [
  'Camera Bodies',
  'Prime Lenses',
  'Zoom Lenses',
  'Telephoto Lenses',
  'Tripods',
  'Gimbals',
  'Lighting Equipment',
  'Flash Equipment',
  'Reflectors',
  'Microphones',
  'Audio Recorders',
  'Monitoring Equipment',
  'Memory Cards',
  'Batteries',
  'Storage Devices',
  'Studio Backdrops',
  'Other Accessories',
] as const;

export const REFERENCE_PREFIXES: Record<string, string> = {
  lead: 'LEAD',
  client: 'CLT',
  quotation: 'QUO',
  booking: 'BK',
  project: 'PRJ',
  shoot: 'SHOOT',
  equipment: 'EQP',
  mediaCollection: 'MED',
  gallery: 'GAL',
  selection: 'SEL',
  album: 'ALB',
  proof: 'PROOF',
  print: 'PRINT',
  invoice: 'INV',
  receipt: 'RCT',
  expense: 'EXP',
  workOrder: 'WO',
  vendor: 'VND',
  employee: 'EMP',
  refund: 'REF',
  creditNote: 'CN',
};
