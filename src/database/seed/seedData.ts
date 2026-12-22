import { db } from '@/database/db';
import { generateDemoPhotoDataUrl } from '@/lib/demoMedia';
import { formatRefNumber, calculateDocumentTotals } from '@/domain/calculations';
import {
  BRANDING,
  LEAD_SOURCES,
  LEAD_STATUSES,
  PIPELINE_STAGES,
  EDITING_STAGES,
  PHOTOGRAPHY_CATEGORIES,
  type PhotographyCategory,
} from '@/domain/constants';
import type {
  Branch,
  StudioProfile,
  Lead,
  Client,
  Consultation,
  PhotographyPackage,
  Quotation,
  Booking,
  PhotographyProject,
  ShootSession,
  ShotListItem,
  TeamMember,
  StudioSpace,
  EquipmentItem,
  EquipmentReservation,
  MaintenanceRecord,
  MediaAsset,
  MediaCollection,
  EditingTask,
  VideoDeliverable,
  GalleryCollection,
  GalleryComment,
  AlbumOrder,
  PrintOrder,
  Deliverable,
  Vendor,
  VendorWorkOrder,
  Invoice,
  PaymentRecord,
  ExpenseRecord,
  RefundRecord,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  ClientFeedback,
  AppNotification,
  ActivityLog,
  AppSettings,
  ReferenceCounter,
} from '@/domain/types';

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const FIRST_NAMES = [
  'Arjun', 'Meera', 'Karthik', 'Nandhini', 'Aditya', 'Priya', 'Ananya', 'Vikram',
  'Divya', 'Surya', 'Kavya', 'Pranav', 'Aishwarya', 'Rohan', 'Deepika', 'Siddharth',
  'Harini', 'Vishal', 'Keerthana', 'Nikhil', 'Shruti', 'Manoj', 'Lakshmi', 'Tarun',
  'Sneha', 'Gokul', 'Pavithra', 'Varun', 'Roshni', 'Ashwin',
];
const LAST_NAMES = [
  'Sundaram', 'Krishnan', 'Rajan', 'Nair', 'Subramanian', 'Menon', 'Iyengar', 'Balaji',
  'Natarajan', 'Venkatesh', 'Rajendran', 'Murugan', 'Pillai', 'Srinivasan', 'Ramesh',
];

const CITIES = ['Erode', 'Coimbatore', 'Chennai', 'Salem', 'Tiruppur', 'Madurai', 'Trichy'];
const LOCATIONS = [
  'Kaveri Heritage Mandapam, Erode',
  'Surya Grand Courtyard, Coimbatore',
  'East Coast Pavilion, Chennai',
  'LEO Main Daylight Studio, Erode',
  'Nilgiri Mist Estate, Coonoor',
  'Bharathi Cultural Hall, Erode',
  'Marina Terrace Conservatory, Chennai',
  'RS Puram Atrium, Coimbatore',
];

export async function seedDatabaseIfEmpty(force = false): Promise<void> {
  if (!force) {
    const count = await db.branches.count();
    if (count > 0) return;
  }

  const now = new Date();
  const year = now.getFullYear();

  const studioProfile: StudioProfile = {
    id: 'studio-main',
    studioName: 'LEO Creative Studios — Demo',
    businessType: 'Photography & Cinematography Production House',
    address: '42 Heritage Arcade, Perundurai Road (Demo Address)',
    city: 'Erode',
    state: 'Tamil Nadu',
    phone: '+91 98XXX XX410',
    email: 'studio-demo@example.com',
    documentDisplayName: 'LEO Creative Studios (Demonstration)',
    taxLabel: 'Configured Tax — Demo',
    defaultTaxRate: 18,
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    cancellationPolicy:
      'Demonstration policy: 30+ days prior eligible for 75% refund less administrative retainer; 15–29 days eligible for 40% refund. Not a legally binding agreement.',
  };

  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'Erode Flagship Studio',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: '42 Heritage Arcade, Perundurai Road (Demo)',
      phone: '+91 98XXX XX410',
      email: 'erode-demo@example.com',
      isPrimary: true,
      active: true,
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Coimbatore Studio',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '18 Race Course Avenue (Demo)',
      phone: '+91 98XXX XX420',
      email: 'coimbatore-demo@example.com',
      isPrimary: false,
      active: true,
    },
    {
      id: 'br-chn',
      code: 'CHN',
      name: 'Chennai Editorial Lounge',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: '91 Nungambakkam High Road (Demo)',
      phone: '+91 98XXX XX430',
      email: 'chennai-demo@example.com',
      isPrimary: false,
      active: true,
    },
  ];

  const basePackages: Array<{
    code: string;
    name: string;
    category: PhotographyCategory;
    price: number;
    hours: number;
    ph: number;
    cin: number;
    est: number;
    edited: number;
    album: boolean;
    video: string;
  }> = [
    { code: 'PKG-001', name: 'Basic Studio Portrait Session', category: 'Portrait', price: 3500, hours: 2, ph: 1, cin: 0, est: 60, edited: 15, album: false, video: 'None' },
    { code: 'PKG-002', name: 'Family Photography Package', category: 'Family', price: 7500, hours: 3, ph: 1, cin: 0, est: 120, edited: 30, album: false, video: 'None' },
    { code: 'PKG-003', name: 'Engagement Photography', category: 'Engagement', price: 18000, hours: 5, ph: 1, cin: 0, est: 280, edited: 80, album: false, video: 'Optional Highlight Reel' },
    { code: 'PKG-004', name: 'Pre-wedding Photography', category: 'Pre-wedding', price: 25000, hours: 6, ph: 2, cin: 0, est: 350, edited: 100, album: false, video: 'Save-the-date Teaser' },
    { code: 'PKG-005', name: 'Traditional Wedding Photography', category: 'Wedding', price: 45000, hours: 10, ph: 2, cin: 0, est: 800, edited: 220, album: true, video: 'None' },
    { code: 'PKG-006', name: 'Wedding Photography & Videography', category: 'Wedding', price: 85000, hours: 14, ph: 2, cin: 1, est: 1200, edited: 350, album: true, video: 'Full Traditional Video + 4 Min Highlight' },
    { code: 'PKG-007', name: 'Premium Candid Wedding Package', category: 'Wedding', price: 125000, hours: 18, ph: 3, cin: 1, est: 1800, edited: 500, album: true, video: 'Cinematic Teaser + Highlight Film' },
    { code: 'PKG-008', name: 'Luxury Wedding Cinematic Package', category: 'Wedding', price: 225000, hours: 24, ph: 4, cin: 2, est: 2600, edited: 750, album: true, video: 'Feature Wedding Film + Teaser + 3 Reels' },
    { code: 'PKG-009', name: 'Corporate Event Photography', category: 'Corporate Event', price: 30000, hours: 8, ph: 2, cin: 0, est: 500, edited: 150, album: false, video: 'Optional Event Recap' },
    { code: 'PKG-010', name: 'Product Photography Package', category: 'Product Photography', price: 15000, hours: 5, ph: 1, cin: 0, est: 180, edited: 45, album: false, video: 'None' },
    { code: 'PKG-011', name: 'Maternity Photography Session', category: 'Maternity', price: 12000, hours: 3, ph: 1, cin: 0, est: 150, edited: 35, album: false, video: 'Short Story Reel' },
    { code: 'PKG-012', name: 'Fashion Portfolio Package', category: 'Fashion', price: 20000, hours: 5, ph: 1, cin: 0, est: 240, edited: 50, album: false, video: 'Behind-the-scenes Reel' },
    { code: 'PKG-013', name: 'Baby Milestone Studio Session', category: 'Baby Photography', price: 9500, hours: 3, ph: 1, cin: 0, est: 130, edited: 30, album: false, video: 'None' },
    { code: 'PKG-014', name: 'Architectural Interior Showcase', category: 'Architectural Photography', price: 28000, hours: 7, ph: 1, cin: 0, est: 200, edited: 45, album: false, video: 'None' },
    { code: 'PKG-015', name: 'Artisan Food & Menu Collection', category: 'Food Photography', price: 16500, hours: 5, ph: 1, cin: 0, est: 160, edited: 40, album: false, video: 'Short Table Reel' },
    { code: 'PKG-016', name: 'Outdoor Lifestyle Editorial', category: 'Outdoor Lifestyle', price: 14000, hours: 4, ph: 1, cin: 0, est: 180, edited: 45, album: false, video: 'None' },
    { code: 'PKG-017', name: 'Commercial Brand Campaign', category: 'Commercial Campaign', price: 65000, hours: 10, ph: 2, cin: 1, est: 600, edited: 120, album: false, video: '60s Brand Film + Cutdowns' },
    { code: 'PKG-018', name: 'Executive Corporate Headshots', category: 'Corporate Event', price: 11000, hours: 4, ph: 1, cin: 0, est: 120, edited: 30, album: false, video: 'None' },
    { code: 'PKG-019', name: 'Intimate Muhurtham Coverage', category: 'Wedding', price: 58000, hours: 8, ph: 2, cin: 1, est: 900, edited: 260, album: true, video: '3 Min Ceremony Film' },
    { code: 'PKG-020', name: 'Heritage Couple Story Session', category: 'Pre-wedding', price: 32000, hours: 8, ph: 2, cin: 1, est: 420, edited: 120, album: true, video: '2 Min Story Teaser' },
  ];

  const packages: PhotographyPackage[] = basePackages.map((p, i) => ({
    id: `pkg-${i + 1}`,
    code: p.code,
    name: p.name,
    category: p.category,
    description: `Curated demonstration ${p.category.toLowerCase()} coverage including lighting setup, colour grading workflow, and interactive client gallery preview.`,
    durationHours: p.hours,
    photographers: p.ph,
    cinematographers: p.cin,
    estimatedImages: p.est,
    editedImages: p.edited,
    videoDeliverables: p.video,
    albumIncluded: p.album,
    albumDetails: p.album ? '12x18 Layflat Silk Matte Album (40 sheets)' : 'Available as add-on',
    printIncluded: p.album,
    printDetails: p.album ? '2 Framed 12x18 Fine Art Prints' : 'Available as add-on',
    deliveryDays: p.album ? 28 : 14,
    basePrice: p.price,
    additionalHourRate: Math.round(p.price * 0.08),
    inclusions: [
      `${p.ph} Lead/Associate Photographer(s)`,
      p.cin > 0 ? `${p.cin} Cinematographer(s)` : 'Dedicated Lighting Assistant',
      `Approx. ${p.edited} curated edited frames`,
      'Interactive Demonstration Client Gallery',
    ],
    exclusions: ['Outstation travel & lodging (billed separately)', 'Additional album sheets beyond scope'],
    active: true,
    createdAt: addDays(now, -120),
  }));

  const teamData: Array<[string, string, string, string, string, number]> = [
    ['Karthikeya Vel', 'Lead Photographer', 'Candid Photography', 'br-erode', 'Full-time', 18000],
    ['Madhavi Rao', 'Senior Photographer', 'Traditional Photography', 'br-erode', 'Full-time', 15000],
    ['Senthil Nathan', 'Cinematographer', 'Wedding Cinematography', 'br-erode', 'Full-time', 20000],
    ['Devika Menon', 'Portrait Specialist', 'Portrait Photography', 'br-cbe', 'Full-time', 12000],
    ['Raghavendra Pai', 'Commercial Photographer', 'Product Photography', 'br-chn', 'Full-time', 16000],
    ['Nandakumar S', 'Photo Editor', 'Photo Editing', 'br-erode', 'Full-time', 6000],
    ['Shilpa Krishnan', 'Senior Retoucher', 'Retouching', 'br-cbe', 'Full-time', 7500],
    ['Aravind Raj', 'Video Editor', 'Video Editing', 'br-erode', 'Full-time', 9500],
    ['Pavani Reddy', 'Album Designer', 'Album Design', 'br-erode', 'Full-time', 8000],
    ['Hariharan M', 'Equipment Manager', 'Commercial Photography', 'br-erode', 'Full-time', 5000],
    ['Keerthi Vasan', 'Booking Executive', 'Traditional Photography', 'br-erode', 'Full-time', 4500],
    ['Soundarya B', 'Client Relationship Lead', 'Portrait Photography', 'br-chn', 'Full-time', 5000],
    ['Prakash Verma', 'Accountant', 'Commercial Photography', 'br-erode', 'Full-time', 6000],
    ['Dinesh Kumar', 'Associate Photographer', 'Candid Photography', 'br-cbe', 'Freelance', 9000],
    ['Anitha Jose', 'Associate Photographer', 'Portrait Photography', 'br-chn', 'Freelance', 8500],
    ['Vijay Anand', 'Drone & Gimbal Op', 'Wedding Cinematography', 'br-cbe', 'Freelance', 11000],
    ['Meenakshi T', 'Album Designer', 'Album Design', 'br-chn', 'Contract', 7000],
    ['Surya Narayanan', 'Video Editor', 'Video Editing', 'br-chn', 'Freelance', 8000],
    ['Gayathri R', 'Photo Editor', 'Photo Editing', 'br-erode', 'Full-time', 5500],
    ['Balasubramanian', 'Studio Manager', 'Traditional Photography', 'br-erode', 'Full-time', 12000],
  ];

  const teamMembers: TeamMember[] = teamData.map((t, i) => ({
    id: `tm-${i + 1}`,
    refNo: `TM-${String(i + 1).padStart(3, '0')}`,
    name: t[0],
    role: t[1],
    specialization: t[2],
    experience: `${3 + (i % 9)} years (Fictional Demo Profile)`,
    branchId: t[3],
    availability: i % 5 === 0 ? 'On Shoot' : i % 7 === 0 ? 'Editing' : 'Available',
    categories: [PHOTOGRAPHY_CATEGORIES[i % PHOTOGRAPHY_CATEGORIES.length], PHOTOGRAPHY_CATEGORIES[(i + 2) % PHOTOGRAPHY_CATEGORIES.length]],
    employmentType: t[4] as TeamMember['employmentType'],
    projectFee: t[5],
    phone: `+91 97XXX XX${String(100 + i).slice(-3)}`,
    email: `${t[0].toLowerCase().replace(/[^a-z]/g, '.')}@example.com`,
    rating: Number((4.5 + (i % 5) * 0.1).toFixed(1)),
    notes: 'Fictional studio team member record for demonstration scheduling.',
  }));

  const studioSpaces: StudioSpace[] = [
    { id: 'sp-1', code: 'ST-ERD-1', name: 'Main Daylight Cyclorama', type: 'Main Photography Studio', branchId: 'br-erode', capacity: 18, facilities: ['Profoto Strobes', 'North Daylight Window', 'Makeup Bay'], workingHours: '08:00 - 21:00', hourlyRate: 2500, status: 'Available' },
    { id: 'sp-2', code: 'ST-ERD-2', name: 'Editorial Portrait Suite', type: 'Portrait Studio', branchId: 'br-erode', capacity: 6, facilities: ['Seamless Paper Rolls', 'Continuous LEDs', 'Tethering Desk'], workingHours: '09:00 - 20:00', hourlyRate: 1500, status: 'Occupied' },
    { id: 'sp-3', code: 'ST-ERD-3', name: 'Tabletop Product Bay', type: 'Product Photography Studio', branchId: 'br-erode', capacity: 5, facilities: ['Overhead Rig', 'Macro Rail', 'Prop Library'], workingHours: '09:00 - 19:00', hourlyRate: 1800, status: 'Available' },
    { id: 'sp-4', code: 'ST-CBE-1', name: 'Coimbatore Creative Set', type: 'Creative Set', branchId: 'br-cbe', capacity: 12, facilities: ['Arch Backdrops', 'Warm Practical Lights', 'Client Lounge'], workingHours: '09:00 - 21:00', hourlyRate: 2200, status: 'Available' },
    { id: 'sp-5', code: 'ST-ERD-4', name: 'Color Grading Suite A', type: 'Editing Room', branchId: 'br-erode', capacity: 4, facilities: ['Calibrated 4K Monitors', 'NAS Raid Preview', 'Control Panel'], workingHours: '09:30 - 20:00', hourlyRate: 800, status: 'Available' },
    { id: 'sp-6', code: 'ST-CHN-1', name: 'Chennai Consultation Salon', type: 'Client Consultation Room', branchId: 'br-chn', capacity: 8, facilities: ['Sample Album Wall', '4K Display', 'Espresso Bar'], workingHours: '10:00 - 19:30', hourlyRate: 1000, status: 'Available' },
  ];

  // Equipment (36 diverse assets)
  const eqCatalog: Array<[string, string, string, string, number, number, number]> = [
    ['Full-Frame Mirror Cam A', 'Camera Bodies', 'Sony', 'Alpha A7R V (Demo)', 325000, 3500, 1],
    ['Full-Frame Mirror Cam B', 'Camera Bodies', 'Sony', 'Alpha A7 IV (Demo)', 215000, 2500, 1],
    ['Cinema Hybrid Body A', 'Camera Bodies', 'Sony', 'FX3 (Demo)', 345000, 4200, 1],
    ['Full-Frame Body C', 'Camera Bodies', 'Canon', 'EOS R5 (Demo)', 310000, 3400, 1],
    ['Medium Format Body', 'Camera Bodies', 'Fujifilm', 'GFX 100S II (Demo)', 440000, 5500, 1],
    ['85mm f/1.4 GM II', 'Prime Lenses', 'Sony', 'FE 85mm f/1.4', 155000, 1400, 1],
    ['50mm f/1.2 GM', 'Prime Lenses', 'Sony', 'FE 50mm f/1.2', 175000, 1600, 1],
    ['35mm f/1.4 GM', 'Prime Lenses', 'Sony', 'FE 35mm f/1.4', 125000, 1200, 1],
    ['24-70mm f/2.8 GM II', 'Zoom Lenses', 'Sony', 'FE 24-70mm f/2.8', 185000, 1800, 1],
    ['70-200mm f/2.8 GM II', 'Telephoto Lenses', 'Sony', 'FE 70-200mm f/2.8', 210000, 2100, 1],
    ['90mm f/2.8 Macro', 'Prime Lenses', 'Sony', 'FE 90mm Macro', 85000, 900, 1],
    ['Pro Carbon Tripod 1', 'Tripods', 'Manfrotto', '055 Carbon', 42000, 500, 2],
    ['Video Fluid Head Kit', 'Tripods', 'Sachtler', 'Ace XL (Demo)', 95000, 1100, 1],
    ['3-Axis Gimbal Pro', 'Gimbals', 'DJI', 'RS 4 Pro (Demo)', 88000, 1400, 2],
    ['AD600 Pro Strobe Kit', 'Lighting Equipment', 'Godox', 'AD600Pro', 68000, 1100, 2],
    ['AD200 Pocket Flash', 'Flash Equipment', 'Godox', 'AD200Pro', 29000, 600, 3],
    ['Bi-Color LED 300W', 'Lighting Equipment', 'Aputure', '300X (Demo)', 115000, 1500, 2],
    ['5-in-1 Reflector 110cm', 'Reflectors', 'Westcott', 'Collapsible Gold/Silver', 4500, 200, 4],
    ['Wireless Dual Mic Kit', 'Microphones', 'Rode', 'Wireless PRO', 36000, 700, 2],
    ['Field Audio Recorder', 'Audio Recorders', 'Zoom', 'F6 32-Bit Float', 62000, 900, 1],
    ['7-inch Field Monitor', 'Monitoring Equipment', 'Atomos', 'Shinobi 7', 58000, 800, 2],
    ['CFexpress Type A 160GB', 'Memory Cards', 'Sony', 'Tough 160GB', 28000, 400, 6],
    ['V-Mount Battery 150Wh', 'Batteries', 'SmallRig', 'VB150', 26000, 450, 4],
    ['Portable NVMe 4TB', 'Storage Devices', 'Samsung', 'T9 4TB', 32000, 500, 4],
    ['Linen Backdrop Warm', 'Studio Backdrops', 'Savage', 'Seamless 2.7m', 7500, 300, 3],
    ['Charcoal Velvet Backdrop', 'Studio Backdrops', 'Kate', 'Hand-painted 3x5m', 11000, 450, 2],
    ['Parabolic Softbox 120cm', 'Lighting Equipment', 'Aputure', 'Light Dome III', 19000, 350, 2],
    ['Speedlight V1 Pro', 'Flash Equipment', 'Godox', 'V1Pro Round', 22000, 500, 3],
  ];

  const equipment: EquipmentItem[] = eqCatalog.map((e, i) => ({
    id: `eq-${i + 1}`,
    assetId: formatRefNumber('EQP', year, i + 1, 5, false),
    name: e[0],
    category: e[1],
    brand: e[2],
    model: e[3],
    serialRef: `DEMO-SN-${202400 + i * 17}`,
    purchaseDate: addDays(now, -(240 + i * 14)),
    purchaseCost: e[4],
    ownershipType: i % 10 === 0 ? 'Leased' : 'Owned',
    branchId: branches[i % 3].id,
    storageLocation: i % 3 === 0 ? 'Erode Locker A' : i % 3 === 1 ? 'Coimbatore Vault' : 'Chennai Shelf B',
    rentalRate: e[5],
    quantity: e[6],
    maintenanceDueDate: addDays(now, 15 + (i % 6) * 20),
    conditionNotes: 'Demonstration inventory item; visual check logged.',
    status: i === 6 ? 'Maintenance' : i % 8 === 0 ? 'Issued' : i % 5 === 0 ? 'Reserved' : 'Available',
  }));

  // Clients (36 fictional clients)
  const clients: Client[] = Array.from({ length: 36 }, (_, i) => {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const isFeaturedCouple = i < 3;
    const names = [
      'Arjun & Meera Sundaram',
      'Karthik & Nandhini Rajan',
      'Aditya & Priya Menon',
      'Ananya Krishnan',
      'LEO Demo Lifestyle Brand',
      'LEO Demo Corporate Group',
    ];
    const name = i < names.length ? names[i] : `${fn} ${ln}`;
    const cat = i < 2 ? 'Wedding' : i === 2 ? 'Engagement' : i === 3 ? 'Portrait' : i === 4 ? 'Commercial Campaign' : i === 5 ? 'Corporate Event' : PHOTOGRAPHY_CATEGORIES[i % PHOTOGRAPHY_CATEGORIES.length];
    const types: Client['clientType'][] = ['Wedding Client', 'Couple', 'Individual', 'Family', 'Commercial Client', 'Corporate Client', 'Repeat Client'];
    return {
      id: `clt-${i + 1}`,
      refNo: formatRefNumber('CLT', year, i + 1, 6, false),
      name,
      phone: `+91 98XXX XX${String(200 + i).slice(-3)}`,
      email: `${name.toLowerCase().replace(/[^a-z0-9]/g, '.').slice(0, 22)}@example.com`,
      city: CITIES[i % CITIES.length],
      branchId: branches[i % 3].id,
      preferredCategory: cat,
      preferredLanguage: i % 3 === 0 ? 'Tamil' : 'English',
      assignedConsultant: teamMembers[10 + (i % 2)].name,
      clientType: isFeaturedCouple ? 'Couple' : i === 4 ? 'Commercial Client' : i === 5 ? 'Corporate Client' : types[i % types.length],
      notes: 'Fictional demonstration client profile. Do not store real personal data.',
      archived: false,
      createdAt: addDays(now, -(90 - i)),
      updatedAt: addDays(now, -(i % 15)),
    };
  });

  // Leads (40 leads)
  const leads: Lead[] = Array.from({ length: 40 }, (_, i) => {
    const fn = FIRST_NAMES[(i + 7) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 2) % LAST_NAMES.length];
    const stageIdx = i % PIPELINE_STAGES.length;
    const cat = PHOTOGRAPHY_CATEGORIES[i % PHOTOGRAPHY_CATEGORIES.length];
    const pkg = packages[i % packages.length];
    return {
      id: `lead-${i + 1}`,
      refNo: formatRefNumber('LEAD', year, i + 1, 6, false),
      clientName: i < 6 ? clients[i].name : `${fn} ${ln}`,
      phone: `+91 96XXX XX${String(300 + i).slice(-3)}`,
      email: `lead${i + 1}@example.com`,
      city: CITIES[i % CITIES.length],
      branchId: branches[i % 3].id,
      photographyType: cat,
      eventDate: addDays(now, 12 + i * 4),
      location: LOCATIONS[i % LOCATIONS.length],
      estimatedBudget: pkg.basePrice + (i % 4) * 5000,
      photoRequirements: `${pkg.name} coverage requested`,
      videoRequirements: i % 2 === 0 ? 'Highlight film + teaser' : 'Photography only',
      albumRequirements: i % 3 === 0 ? '40-sheet layflat album' : 'Digital gallery only',
      source: LEAD_SOURCES[i % LEAD_SOURCES.length],
      assignedConsultant: teamMembers[10 + (i % 2)].name,
      followUpDate: addDays(now, (i % 10) - 2),
      status: LEAD_STATUSES[i % LEAD_STATUSES.length],
      pipelineStage: PIPELINE_STAGES[stageIdx],
      priority: i % 4 === 0 ? 'High' : i % 7 === 0 ? 'Urgent' : 'Medium',
      notes: 'Fictional enquiry for CRM pipeline demonstration.',
      clientId: i < 12 ? clients[i].id : undefined,
      archived: false,
      createdAt: addDays(now, -(40 - i)),
      updatedAt: addDays(now, -(i % 8)),
    };
  });

  // Consultations (12)
  const consultations: Consultation[] = Array.from({ length: 12 }, (_, i) => ({
    id: `con-${i + 1}`,
    refNo: `CON-${year}-${String(i + 1).padStart(4, '0')}`,
    clientId: clients[i].id,
    clientName: clients[i].name,
    leadId: leads[i].id,
    branchId: clients[i].branchId,
    consultationDate: addDays(now, i - 5),
    assignedConsultant: teamMembers[10 + (i % 2)].name,
    mode: (['In-Studio', 'Video Call — Demo', 'Phone — Demo', 'On-Location'] as const)[i % 4],
    category: clients[i].preferredCategory,
    eventDate: addDays(now, 20 + i * 7),
    location: LOCATIONS[i % LOCATIONS.length],
    participants: 150 + i * 25,
    preferredStyle: i % 2 === 0 ? 'Warm Editorial Candid' : 'Timeless Traditional',
    teamRequirements: '2 Photographers, 1 Cinematographer',
    videoRequirements: '4-minute highlight film & social reel',
    albumPreferences: '12x18 Linen Hardcover, Silk Matte',
    expectedDeliverables: 'Edited gallery, highlight film, 1 luxury album',
    deliveryDeadline: addDays(now, 50 + i * 7),
    approxBudget: packages[i % 10].basePrice,
    followUpDate: addDays(now, 2 + (i % 5)),
    status: i % 3 === 0 ? 'Approved Scope' : i % 2 === 0 ? 'Completed' : 'Scheduled',
    notes: 'Scope discussion recorded locally for demonstration.',
    createdAt: addDays(now, -15 + i),
  }));

  // Quotations (24)
  const quotations: Quotation[] = Array.from({ length: 24 }, (_, i) => {
    const client = clients[i % clients.length];
    const pkg = packages[i % packages.length];
    const items = [
      { id: `qi-${i}-1`, label: pkg.name, quantity: 1, unitPrice: pkg.basePrice, discount: i % 5 === 0 ? 2000 : 0 },
      ...(i % 2 === 0 ? [{ id: `qi-${i}-2`, label: 'Additional Highlight Reel / Travel Allowance', quantity: 1, unitPrice: 8500, discount: 0 }] : []),
    ];
    const totals = calculateDocumentTotals(items, 18);
    const statuses: Quotation['status'][] = ['Draft', 'Internal Review', 'Shared — Demo', 'Accepted — Demo', 'Converted to Booking', 'Revision Requested'];
    const status = i < 8 ? 'Converted to Booking' : statuses[i % statuses.length];
    return {
      id: `quo-${i + 1}`,
      refNo: formatRefNumber('QUO', year, i + 1, 5, true),
      version: 1,
      clientId: client.id,
      clientName: client.name,
      leadId: leads[i]?.id,
      branchId: client.branchId,
      packageId: pkg.id,
      packageName: pkg.name,
      category: pkg.category,
      shootDate: addDays(now, 10 + i * 5),
      shootDays: pkg.durationHours > 12 ? 2 : 1,
      items,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxRate: 18,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      depositRequired: Math.round(totals.totalAmount * 0.3),
      validUntil: addDays(now, 14 + i),
      deliverySchedule: `${pkg.deliveryDays} days post shoot completion`,
      terms: 'Demo quotation — 30% booking advance required to block dates. Not a legally binding contract.',
      status,
      bookingId: status === 'Converted to Booking' && i < 18 ? `bk-${i + 1}` : undefined,
      createdAt: addDays(now, -(30 - i)),
      updatedAt: addDays(now, -(i % 5)),
    };
  });

  // Featured Photography Projects (16 detailed projects)
  const featuredTitles = [
    'Arjun & Meera — A Timeless Wedding Story',
    'Karthik & Nandhini — Traditional Celebration',
    'Aditya & Priya — Golden Hour Engagement',
    'Ananya — Editorial Portrait Collection',
    'LEO Demo Lifestyle Brand — Commercial Campaign',
    'LEO Demo Corporate Group — Annual Event Coverage',
    'Weekend Family Portrait Collection',
    'Artisan Product Photography Collection',
    'Surya & Kavya — Coastal Pre-wedding',
    'Heritage Courtyard Maternity Story',
    'Nikhil & Shruti — Muhurtham Series',
    'Kaveri Bistro — Autumn Menu Shoot',
    'Studio Loft — Architectural Monograph',
    'Pavithra — Monochrome Fashion Study',
    'Gokul & Roshni — Outdoor Lifestyle',
    'Little Aarav — Baby Milestone Session',
  ];

  const featuredCats: PhotographyCategory[] = [
    'Wedding', 'Wedding', 'Engagement', 'Portrait', 'Commercial Campaign', 'Corporate Event',
    'Family', 'Product Photography', 'Pre-wedding', 'Maternity', 'Wedding', 'Food Photography',
    'Architectural Photography', 'Fashion', 'Outdoor Lifestyle', 'Baby Photography',
  ];

  const bookings: Booking[] = [];
  const projects: PhotographyProject[] = [];
  const shootSessions: ShootSession[] = [];
  const shotLists: ShotListItem[] = [];
  const mediaCollections: MediaCollection[] = [];
  const mediaAssets: MediaAsset[] = [];
  const editingTasks: EditingTask[] = [];
  const videoDeliverables: VideoDeliverable[] = [];
  const galleries: GalleryCollection[] = [];
  const galleryComments: GalleryComment[] = [];
  const albums: AlbumOrder[] = [];
  const printOrders: PrintOrder[] = [];
  const deliverables: Deliverable[] = [];
  const invoices: Invoice[] = [];
  const payments: PaymentRecord[] = [];
  const expenses: ExpenseRecord[] = [];

  for (let i = 0; i < 16; i++) {
    const client = clients[i];
    const cat = featuredCats[i];
    const pkg = packages.find((p) => p.category === cat) || packages[i % packages.length];
    const branch = branches[i % 3];
    const leadPh = teamMembers[i % 5];
    const cin = pkg.cinematographers > 0 ? teamMembers[2] : undefined;
    const shootDate = i < 2 ? addDays(now, i === 0 ? 0 : 1) : addDays(now, (i - 5) * 6);
    const shootEnd = pkg.durationHours > 12 ? addDays(now, (i - 5) * 6 + 1) : shootDate;
    const deadline = addDays(new Date(shootEnd), pkg.deliveryDays);
    const agreed = pkg.basePrice + (i % 3) * 12000;
    const deposit = Math.round(agreed * 0.35);
    const paid = i % 4 === 0 ? agreed : i % 3 === 0 ? Math.round(agreed * 0.65) : deposit;
    const projId = `prj-${i + 1}`;
    const bkId = `bk-${i + 1}`;

    const coverUrl = generateDemoPhotoDataUrl({
      title: featuredTitles[i].split('—')[0].trim(),
      subtitle: `${cat} · ${branch.city}`,
      category: cat,
      seed: i + 101,
      width: 960,
      height: 600,
    });

    const bookingStatus: Booking['status'] =
      i === 0 ? 'Shoot Scheduled' :
      i === 1 ? 'Confirmed' :
      i < 5 ? 'Post-production' :
      i < 9 ? 'Completed' :
      i < 12 ? 'Pending Deposit' : 'Shoot Scheduled';

    bookings.push({
      id: bkId,
      refNo: formatRefNumber('BK', year, i + 1, 5, true),
      clientId: client.id,
      clientName: client.name,
      quotationId: quotations[i]?.id,
      branchId: branch.id,
      packageId: pkg.id,
      packageName: pkg.name,
      category: cat,
      bookingDate: addDays(now, -25 + i),
      shootStartDate: shootDate,
      shootEndDate: shootEnd,
      location: LOCATIONS[i % LOCATIONS.length],
      assignedPhotographerId: leadPh.id,
      assignedPhotographerName: leadPh.name,
      assignedCinematographerId: cin?.id,
      assignedCinematographerName: cin?.name,
      studioSpaceId: i % 3 === 0 ? studioSpaces[i % studioSpaces.length].id : undefined,
      studioSpaceName: i % 3 === 0 ? studioSpaces[i % studioSpaces.length].name : undefined,
      deliverablesSummary: `${pkg.editedImages} edited frames${pkg.albumIncluded ? ' + Layflat Album' : ''}`,
      deliveryDeadline: deadline,
      agreedAmount: agreed,
      depositAmount: deposit,
      paidAmount: paid,
      status: bookingStatus,
      projectId: projId,
      notes: 'Booking snapshot preserves agreed package scope and pricing.',
      archived: false,
      createdAt: addDays(now, -25 + i),
      updatedAt: addDays(now, -2),
    });

    const projectStatus =
      i < 2 ? 'Shoot Scheduled' :
      i < 6 ? 'Post-production' :
      i < 9 ? 'Client Review' :
      i < 12 ? 'Final Production' : 'Completed';

    const editProg = projectStatus === 'Completed' ? 100 : projectStatus === 'Final Production' ? 88 : projectStatus === 'Client Review' ? 76 : projectStatus === 'Post-production' ? 54 : 18;

    projects.push({
      id: projId,
      refNo: formatRefNumber('PRJ', year, i + 1, 5, true),
      title: featuredTitles[i],
      clientId: client.id,
      clientName: client.name,
      bookingId: bkId,
      branchId: branch.id,
      category: cat,
      coverUrl,
      shootStartDate: shootDate,
      shootEndDate: shootEnd,
      deliveryDeadline: deadline,
      location: LOCATIONS[i % LOCATIONS.length],
      leadPhotographer: leadPh.name,
      assignedTeam: [leadPh.name, ...(cin ? [cin.name] : []), teamMembers[5 + (i % 3)].name],
      projectManager: teamMembers[19].name,
      packageScope: pkg.name,
      status: projectStatus,
      editingProgress: editProg,
      galleryStatus: i < 4 ? 'Selection Open — Demo' : i < 8 ? 'Ready for Client Preview' : 'Approved — Demo',
      albumStatus: pkg.albumIncluded ? (i < 3 ? 'Client Review — Demo' : 'Designing') : 'Not Included',
      notes: 'Fictional demonstration photography project record.',
      archived: false,
      createdAt: addDays(now, -24 + i),
      updatedAt: addDays(now, -1),
    });

    shootSessions.push({
      id: `shoot-${i + 1}`,
      refNo: formatRefNumber('SHOOT', year, i + 1, 5, true),
      projectId: projId,
      projectTitle: featuredTitles[i],
      clientName: client.name,
      branchId: branch.id,
      category: cat,
      title: `${cat} Main Session`,
      date: shootDate,
      startTime: i % 2 === 0 ? '07:00' : '10:00',
      endTime: i % 2 === 0 ? '13:30' : '17:00',
      setupMinutes: 45,
      travelMinutes: 30,
      location: LOCATIONS[i % LOCATIONS.length],
      studioSpaceId: i % 3 === 0 ? studioSpaces[i % studioSpaces.length].id : undefined,
      studioSpaceName: i % 3 === 0 ? studioSpaces[i % studioSpaces.length].name : undefined,
      photographerId: leadPh.id,
      photographerName: leadPh.name,
      cinematographerId: cin?.id,
      cinematographerName: cin?.name,
      equipmentSummary: 'A7R V, 24-70 GM II, 85 GM II, AD600 Pro',
      status: i < 2 ? 'Scheduled' : i < 5 ? 'In Progress' : 'Completed',
      notes: 'Setup and travel buffers manually recorded.',
    });

    // Shot list items
    const shotCats = ['Couple Portraits', 'Candid Moments', 'Ceremony Coverage', 'Family Portraits'];
    shotCats.forEach((sc, si) => {
      shotLists.push({
        id: `shot-${i}-${si}`,
        projectId: projId,
        projectTitle: featuredTitles[i],
        shootSessionId: `shoot-${i + 1}`,
        category: sc,
        description: `${sc} key framing for ${featuredTitles[i].split('—')[0].trim()}`,
        assignedPhotographer: leadPh.name,
        orderIndex: si + 1,
        priority: si < 2 ? 'High' : 'Medium',
        status: i >= 5 ? 'Completed' : si === 0 ? 'Recorded Captured' : 'Planned',
        notes: 'Standard studio checklist item.',
      });
    });

    // Media Collection + 8 demo images per project = 128 curated demo assets
    const colId = `mcol-${i + 1}`;
    const colMediaIds: string[] = [];
    const frames = [
      'Signature Cover', 'Golden Light Frame', 'Ceremony Detail', 'Editorial Close-up',
      'Wide Venue Vista', 'Candid Laughter', 'Warm Silhouette', 'Final Gallery Pick',
    ];
    for (let m = 0; m < 8; m++) {
      const mid = `med-${i + 1}-${m + 1}`;
      colMediaIds.push(mid);
      const isPortrait = m === 3 || m === 6;
      const w = isPortrait ? 600 : 800;
      const h = isPortrait ? 800 : 560;
      const dataUrl = generateDemoPhotoDataUrl({
        title: `${frames[m]}`,
        subtitle: `${featuredTitles[i].split('—')[0].trim()} · ${cat}`,
        category: cat,
        seed: i * 13 + m * 7 + 11,
        width: w,
        height: h,
      });
      mediaAssets.push({
        id: mid,
        assetId: `AST-${String(i * 8 + m + 1).padStart(4, '0')}`,
        projectId: projId,
        projectTitle: featuredTitles[i],
        collectionId: colId,
        collectionName: `${featuredTitles[i].split('—')[0].trim()} Highlights`,
        filename: `LEO_${cat.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)}_${String(i + 1).padStart(2, '0')}_${String(m + 1).padStart(3, '0')}.svg`,
        mimeType: 'image/svg+xml',
        width: w,
        height: h,
        sizeBytes: 245000 + m * 31000,
        url: dataUrl,
        thumbnailUrl: dataUrl,
        isLocalBlob: false,
        tags: [cat, frames[m].split(' ')[0], m % 2 === 0 ? 'Editorial' : 'Highlight'],
        rating: 3 + ((i + m) % 3),
        favorite: m === 0 || m === 1 || (i % 2 === 0 && m === 4),
        editingStage: EDITING_STAGES[Math.min(EDITING_STAGES.length - 1, 6 + (m % 5))],
        sourceRights: 'Generated Demonstration Artwork — LEO Studio CRM',
        category: cat,
        caption: `${frames[m]} — Fictional sample frame`,
        archived: false,
        importedAt: addDays(now, -(18 - i)),
      });
    }

    mediaCollections.push({
      id: colId,
      refNo: formatRefNumber('MED', year, i + 1, 5, true),
      projectId: projId,
      projectTitle: featuredTitles[i],
      name: `${featuredTitles[i].split('—')[0].trim()} Highlights`,
      category: cat,
      coverUrl,
      description: `Curated demonstration collection for ${featuredTitles[i]}.`,
      itemCount: colMediaIds.length,
      createdAt: addDays(now, -(18 - i)),
    });

    // Editing tasks
    editingTasks.push({
      id: `edt-${i + 1}`,
      projectId: projId,
      projectTitle: featuredTitles[i],
      collectionName: `${featuredTitles[i].split('—')[0].trim()} Highlights`,
      assignedEditor: teamMembers[5 + (i % 2)].name,
      editingType: i % 3 === 0 ? 'Colour Correction' : i % 3 === 1 ? 'Skin Retouching' : 'Fine Art Edit',
      imageCount: pkg.editedImages,
      completedCount: Math.round((pkg.editedImages * editProg) / 100),
      priority: i < 3 ? 'Urgent' : i < 7 ? 'High' : 'Medium',
      assignedDate: addDays(now, -10),
      dueDate: addDays(now, 3 + i * 2),
      status: EDITING_STAGES[(i * 2) % EDITING_STAGES.length],
      notes: 'Workflow status demonstration only — no external Lightroom operations claimed.',
    });

    if (pkg.cinematographers > 0 || i % 3 === 0) {
      videoDeliverables.push({
        id: `vid-${i + 1}`,
        projectId: projId,
        projectTitle: featuredTitles[i],
        type: i % 3 === 0 ? 'Wedding Highlight Film' : i % 3 === 1 ? 'Cinematic Teaser' : 'Social Media Reel',
        assignedEditor: teamMembers[7].name,
        expectedDuration: i % 3 === 0 ? '04:30' : i % 3 === 1 ? '01:15' : '00:45',
        dueDate: addDays(now, 6 + i * 2),
        versionNumber: 1 + (i % 2),
        status: i < 2 ? 'Review Pending' : i < 5 ? 'Editing' : 'Approved — Demo',
        notes: 'Tracked video milestone record.',
      });
    }

    // Client Galleries (12 galleries)
    if (i < 12) {
      const galId = `gal-${i + 1}`;
      galleries.push({
        id: galId,
        refNo: formatRefNumber('GAL', year, i + 1, 5, true),
        name: featuredTitles[i],
        clientId: client.id,
        clientName: client.name,
        projectId: projId,
        projectTitle: featuredTitles[i],
        branchId: branch.id,
        type: `${cat} Collection`,
        coverUrl,
        description: `An editorial demonstration preview showcasing curated ${cat.toLowerCase()} frames for ${client.name}.`,
        collectionDate: shootDate,
        mediaIds: colMediaIds,
        sections: [
          { id: `sec-${i}-1`, title: 'Signature Highlights', mediaIds: colMediaIds.slice(0, 4) },
          { id: `sec-${i}-2`, title: 'Story & Details', mediaIds: colMediaIds.slice(4) },
        ],
        layout: i % 3 === 0 ? 'Editorial Masonry' : i % 3 === 1 ? 'Clean Grid' : 'Collection-based Gallery',
        selectionEnabled: true,
        selectionLimit: 5,
        commentsEnabled: true,
        downloadEnabled: true,
        watermarkEnabled: i % 2 === 0,
        watermarkText: 'LEO STUDIO · DEMO PREVIEW',
        watermarkOpacity: 28,
        watermarkPosition: 'bottom-right',
        status: i < 3 ? 'Selection Open — Demo' : i < 7 ? 'Ready for Client Preview' : 'Approved — Demo',
        favoriteMediaIds: [colMediaIds[0], colMediaIds[2]],
        selectedMediaIds: i < 3 ? [colMediaIds[0], colMediaIds[1], colMediaIds[3]] : [colMediaIds[0], colMediaIds[1], colMediaIds[2], colMediaIds[4]],
        selectionStatus: i < 3 ? 'Selection in Progress' : 'Submitted — Demo',
        selectionVersions: i >= 3 ? [{ version: 1, submittedAt: addDays(now, -2), mediaIds: [colMediaIds[0], colMediaIds[1], colMediaIds[2], colMediaIds[4]], note: 'Demo submitted selection for album layout.' }] : [],
        archived: false,
        createdAt: addDays(now, -14 + i),
        updatedAt: addDays(now, -1),
      });

      if (i < 6) {
        galleryComments.push({
          id: `gcm-${i + 1}`,
          galleryId: galId,
          mediaId: colMediaIds[1],
          mediaFilename: `LEO_FRAME_002.svg`,
          reviewerName: client.name,
          category: i % 2 === 0 ? 'Colour Adjustment Request' : 'Album Placement Request',
          text: i % 2 === 0 ? 'Please keep this frame warm and use it as an album opening spread.' : 'Could we crop slightly tighter on the portrait frame?',
          resolved: i >= 3,
          createdAt: addDays(now, -2),
        });
      }
    }

    // Albums & Print Orders for first 6 projects
    if (i < 6) {
      const albId = `alb-${i + 1}`;
      const gal = galleries[i];
      const coverImg = mediaAssets.find((a) => a.id === gal.mediaIds[0])?.url || coverUrl;
      const img2 = mediaAssets.find((a) => a.id === gal.mediaIds[1])?.url || coverUrl;
      const img3 = mediaAssets.find((a) => a.id === gal.mediaIds[2])?.url || coverUrl;
      const img4 = mediaAssets.find((a) => a.id === gal.mediaIds[3])?.url || coverUrl;

      albums.push({
        id: albId,
        refNo: formatRefNumber('ALB', year, i + 1, 5, true),
        clientId: client.id,
        clientName: client.name,
        projectId: projId,
        projectTitle: featuredTitles[i],
        galleryId: gal.id,
        albumType: i < 2 ? 'Premium Wedding Album' : 'Coffee Table Album',
        size: '12 × 18 in (Spread 12 × 36)',
        pageCount: 4,
        coverStyle: 'Warm Linen Hardcover · Bronze Foil',
        paperType: 'Silk Matte Archival 300 GSM',
        selectedMediaIds: gal.selectedMediaIds,
        assignedDesigner: teamMembers[8].name,
        vendorId: 'vnd-1',
        vendorName: 'Kaveri Heritage Albums — Demo',
        agreedPrice: 18500,
        designDeadline: addDays(now, 8 + i * 3),
        deliveryDate: addDays(now, 22 + i * 3),
        status: i === 0 ? 'Client Review — Demo' : i === 1 ? 'Proof Ready' : 'Designing',
        pages: [
          {
            id: `ap-${i}-1`,
            pageNumber: 1,
            title: 'Opening Spread',
            template: 'Single Hero',
            background: '#FAF8F5',
            elements: [
              { id: `el-${i}-1a`, type: 'image', mediaId: gal.mediaIds[0], imageUrl: coverImg, x: 40, y: 36, width: 720, height: 360, rotation: 0, opacity: 1 },
              { id: `el-${i}-1b`, type: 'text', text: featuredTitles[i].split('—')[0].trim(), x: 200, y: 416, width: 400, height: 40, rotation: 0, opacity: 1, fontSize: 22, color: '#29282A', fontFamily: 'Playfair Display' },
            ],
          },
          {
            id: `ap-${i}-2`,
            pageNumber: 2,
            title: 'Couple Story Spread',
            template: 'Two Split',
            background: '#FFFFFF',
            elements: [
              { id: `el-${i}-2a`, type: 'image', mediaId: gal.mediaIds[1], imageUrl: img2, x: 36, y: 48, width: 350, height: 380, rotation: 0, opacity: 1 },
              { id: `el-${i}-2b`, type: 'image', mediaId: gal.mediaIds[2], imageUrl: img3, x: 414, y: 48, width: 350, height: 380, rotation: 0, opacity: 1 },
            ],
          },
          {
            id: `ap-${i}-3`,
            pageNumber: 3,
            title: 'Editorial Trio',
            template: 'Three Editorial',
            background: '#F4F1EB',
            elements: [
              { id: `el-${i}-3a`, type: 'image', mediaId: gal.mediaIds[3], imageUrl: img4, x: 36, y: 36, width: 420, height: 408, rotation: 0, opacity: 1 },
              { id: `el-${i}-3b`, type: 'image', mediaId: gal.mediaIds[1], imageUrl: img2, x: 476, y: 36, width: 288, height: 194, rotation: 0, opacity: 1 },
              { id: `el-${i}-3c`, type: 'image', mediaId: gal.mediaIds[2], imageUrl: img3, x: 476, y: 250, width: 288, height: 194, rotation: 0, opacity: 1 },
            ],
          },
          {
            id: `ap-${i}-4`,
            pageNumber: 4,
            title: 'Closing Note',
            template: 'Text & Portrait',
            background: '#242425',
            elements: [
              { id: `el-${i}-4a`, type: 'image', mediaId: gal.mediaIds[0], imageUrl: coverImg, x: 60, y: 70, width: 320, height: 340, rotation: 0, opacity: 1 },
              { id: `el-${i}-4b`, type: 'text', text: 'Every Frame. Every Client.\nPerfectly Preserved.', x: 420, y: 190, width: 320, height: 90, rotation: 0, opacity: 0.9, fontSize: 20, color: '#D9B183', fontFamily: 'Playfair Display' },
            ],
          },
        ],
        proofVersion: 1,
        proofStatus: i < 2 ? 'Client Preview Ready' : i < 4 ? 'Approved — Demo' : 'Draft',
        proofComments: i < 2 ? [{ id: `pc-${i}`, pageNumber: 1, reviewer: client.name, text: 'Love the serif typography on the opening spread!', resolved: false, createdAt: addDays(now, -1) }] : [],
        createdAt: addDays(now, -8),
        updatedAt: addDays(now, -1),
      });

      printOrders.push({
        id: `prt-${i + 1}`,
        refNo: formatRefNumber('PRINT', year, i + 1, 5, true),
        projectId: projId,
        projectTitle: featuredTitles[i],
        clientName: client.name,
        albumOrderId: albId,
        productType: i % 2 === 0 ? 'Photo Album' : 'Framed Photographs',
        size: i % 2 === 0 ? '12 × 18 in' : '16 × 24 in',
        quantity: i % 2 === 0 ? 1 : 2,
        material: 'Silk Matte Archival',
        vendorId: 'vnd-1',
        vendorName: 'Kaveri Heritage Albums — Demo',
        agreedCost: i % 2 === 0 ? 7800 : 3400,
        expectedDeliveryDate: addDays(now, 14 + i * 3),
        status: i < 2 ? 'Submitted — Demo' : i < 4 ? 'Production Status Recorded' : 'Received',
        notes: 'Simulated print order — no external vendor API called.',
        createdAt: addDays(now, -5),
      });
    }

    deliverables.push({
      id: `del-${i + 1}`,
      projectId: projId,
      projectTitle: featuredTitles[i],
      clientName: client.name,
      category: i % 3 === 0 ? 'Edited Photo Collection' : i % 3 === 1 ? 'Wedding Album' : 'Wedding Highlight Film',
      quantity: 1,
      dueDate: deadline,
      assignedTo: teamMembers[5 + (i % 4)].name,
      deliveryMethod: i % 2 === 0 ? 'Digital Gallery — Demo' : 'Physical Handover — Demo',
      status: i < 5 ? 'In Production' : i < 10 ? 'Ready' : 'Delivered — Demo',
      notes: 'Deliverable milestone tracked locally.',
    });

    // Invoice + Payments + Expense per project
    const lineItems = [{ id: `il-${i}-1`, description: `${pkg.name} (${cat})`, quantity: 1, unitPrice: agreed, discount: 0 }];
    const totals = calculateDocumentTotals(lineItems, 18);
    const invPaid = Math.min(paid, totals.totalAmount);
    const invStatus: Invoice['status'] =
      invPaid >= totals.totalAmount ? 'Paid' : invPaid > 0 ? 'Partially Paid' : i % 5 === 0 ? 'Overdue' : 'Issued';

    const invId = `inv-${i + 1}`;
    invoices.push({
      id: invId,
      refNo: formatRefNumber('INV', year, i + 1, 5, true),
      clientId: client.id,
      clientName: client.name,
      projectId: projId,
      projectTitle: featuredTitles[i],
      bookingId: bkId,
      branchId: branch.id,
      invoiceDate: addDays(now, -18 + i),
      dueDate: addDays(now, i - 3),
      lines: lineItems,
      taxRate: 18,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      paidAmount: invPaid,
      creditedAmount: 0,
      status: invStatus,
      paymentTerms: '35% booking advance, balance before album delivery (Demo).',
      notes: 'Demonstration invoice — not valid for statutory tax filing.',
      createdAt: addDays(now, -18 + i),
    });

    if (invPaid > 0) {
      payments.push({
        id: `pay-${i + 1}`,
        refNo: formatRefNumber('RCT', year, i + 1, 5, true),
        clientId: client.id,
        clientName: client.name,
        bookingId: bkId,
        projectId: projId,
        projectTitle: featuredTitles[i],
        invoiceId: invId,
        invoiceRef: formatRefNumber('INV', year, i + 1, 5, true),
        branchId: branch.id,
        milestone: invPaid >= totals.totalAmount ? 'Final Settlement' : 'Booking Advance',
        amount: invPaid,
        paymentDate: i < 2 ? addDays(now, 0) : addDays(now, -10 + (i % 8)),
        method: i % 3 === 0 ? 'UPI — Simulated' : i % 3 === 1 ? 'Bank Transfer — Simulated' : 'Card — Simulated',
        transactionRef: `DEMO-TXN-${202600 + i * 31}`,
        notes: 'Simulated payment receipt recorded locally.',
      });
    }

    expenses.push({
      id: `exp-${i + 1}`,
      refNo: formatRefNumber('EXP', year, i + 1, 5, true),
      projectId: projId,
      projectTitle: featuredTitles[i],
      branchId: branch.id,
      category: i % 4 === 0 ? 'Album Printing' : i % 4 === 1 ? 'Photographer Fees' : i % 4 === 2 ? 'Equipment Rental' : 'Transportation',
      description: `Direct production expense for ${featuredTitles[i].split('—')[0].trim()}`,
      amount: Math.round(agreed * (0.18 + (i % 4) * 0.04)),
      date: addDays(now, -12 + (i % 9)),
      payee: i % 4 === 0 ? 'Kaveri Heritage Albums — Demo' : teamMembers[i % 8].name,
      method: 'Bank Transfer — Simulated',
      status: i % 3 === 0 ? 'Approved' : 'Paid',
      notes: 'Single-counted direct project expense.',
    });
  }

  // Equipment Reservations (12)
  const equipmentReservations: EquipmentReservation[] = Array.from({ length: 12 }, (_, i) => ({
    id: `er-${i + 1}`,
    projectId: projects[i].id,
    projectTitle: projects[i].title,
    shootSessionId: shootSessions[i].id,
    equipmentId: equipment[i].id,
    equipmentName: equipment[i].name,
    quantity: 1,
    assignedTo: projects[i].leadPhotographer,
    startDate: shootSessions[i].date,
    endDate: projects[i].shootEndDate,
    pickupLocation: branches[i % 3].name,
    returnDeadline: addDays(new Date(projects[i].shootEndDate), 1),
    status: i === 2 ? 'Overdue' : i < 5 ? 'Issued' : i < 9 ? 'Reserved' : 'Returned',
    notes: 'Serialized reservation tracked to avoid overlap.',
  }));

  const maintenance: MaintenanceRecord[] = [
    {
      id: 'mnt-1',
      equipmentId: equipment[6].id,
      equipmentName: equipment[6].name,
      category: 'Sensor & Focus Calibration',
      issueDescription: 'Scheduled optical check & autofocus micro-adjustment (Demo).',
      provider: 'Precision Camera Care — Demo',
      scheduledDate: addDays(now, -2),
      expectedCompletion: addDays(now, 3),
      cost: 4500,
      status: 'In Progress',
      notes: 'Item blocked from new reservations during service.',
    },
  ];

  // Vendors (10)
  const vendorDefs: Array<[string, string, string, number]> = [
    ['Kaveri Heritage Albums — Demo', 'Album Manufacturer', 'Coimbatore', 7800],
    ['Madras Fine Art Prints — Demo', 'Photo Printing Partner', 'Chennai', 2400],
    ['Apex Cine Rentals — Demo', 'Equipment Rental Company', 'Chennai', 5500],
    ['Classic Frames Studio — Demo', 'Framing Supplier', 'Erode', 1800],
    ['Artistry Bridal MUA — Demo', 'Makeup Artist', 'Erode', 12000],
    ['Vanguard Transit Co — Demo', 'Transportation Provider', 'Coimbatore', 4200],
    ['Lumina Freelance Collective', 'Freelance Cinematographer', 'Chennai', 15000],
    ['Chroma Grading Lab — Demo', 'Freelance Editor', 'Coimbatore', 6500],
    ['Pavilion Studio Spaces — Demo', 'Studio Rental Partner', 'Chennai', 9000],
    ['Velvet Binding Works — Demo', 'Album Manufacturer', 'Erode', 6900],
  ];

  const vendors: Vendor[] = vendorDefs.map((v, i) => ({
    id: `vnd-${i + 1}`,
    refNo: formatRefNumber('VND', year, i + 1, 5, false),
    name: v[0],
    category: v[1],
    city: v[2],
    services: `${v[1]} demonstration services`,
    phone: `+91 94XXX XX${String(500 + i).slice(-3)}`,
    email: `vendor${i + 1}@example.com`,
    standardRate: v[3],
    paymentTerms: 'Net 15 (Demo)',
    status: 'Active',
    notes: 'Fictional supplier record — no real orders transmitted.',
  }));

  const vendorWorkOrders: VendorWorkOrder[] = Array.from({ length: 8 }, (_, i) => ({
    id: `wo-${i + 1}`,
    refNo: formatRefNumber('WO', year, i + 1, 5, true),
    projectId: projects[i].id,
    projectTitle: projects[i].title,
    vendorId: vendors[i % vendors.length].id,
    vendorName: vendors[i % vendors.length].name,
    category: vendors[i % vendors.length].category,
    description: `${vendors[i % vendors.length].category} fulfilment for ${projects[i].title.split('—')[0].trim()}`,
    quantity: 1,
    agreedCost: vendors[i % vendors.length].standardRate,
    paidAmount: i % 2 === 0 ? vendors[i % vendors.length].standardRate : Math.round(vendors[i % vendors.length].standardRate * 0.5),
    scheduledDate: addDays(now, -6 + i),
    dueDate: addDays(now, 7 + i),
    status: i % 3 === 0 ? 'Closed' : i % 3 === 1 ? 'Payment Pending' : 'Confirmed — Demo',
    notes: 'Linked payable commitment recorded once.',
  }));

  const refunds: RefundRecord[] = [
    {
      id: 'ref-1',
      refNo: formatRefNumber('REF', year, 1, 5, true),
      bookingId: bookings[11].id,
      clientName: clients[11].name,
      cancellationDate: addDays(now, -3),
      reason: 'Date postponed indefinitely by fictional client.',
      recordedPaid: 15000,
      approvedCharges: 3500,
      eligibleRefund: 11500,
      refundedAmount: 0,
      status: 'Pending Review',
      notes: 'Simulated cancellation review record.',
    },
  ];

  // Employees, Attendance, Leave, Payroll
  const employees: Employee[] = teamMembers.slice(0, 12).map((tm, i) => ({
    id: `emp-${i + 1}`,
    refNo: formatRefNumber('EMP', year, i + 1, 5, false),
    name: tm.name,
    designation: tm.role,
    department: tm.role.includes('Editor') ? 'Post-Production' : tm.role.includes('Album') ? 'Design' : tm.role.includes('Account') ? 'Finance' : 'Creative Operations',
    branchId: tm.branchId,
    employmentType: tm.employmentType === 'Contract' ? 'Part-time' : tm.employmentType,
    joiningDate: addDays(now, -(300 + i * 45)),
    phone: tm.phone,
    email: tm.email,
    basicSalary: 28000 + (i % 5) * 8500,
    allowances: 4500 + (i % 3) * 1500,
    projectFee: tm.projectFee,
    active: true,
  }));

  const attendance: AttendanceRecord[] = employees.slice(0, 8).map((e, i) => ({
    id: `att-${i + 1}`,
    employeeId: e.id,
    employeeName: e.name,
    date: addDays(now, 0),
    shift: i % 3 === 0 ? 'Shoot Duty' : 'General',
    checkIn: '09:10',
    checkOut: i % 4 === 0 ? '18:45' : '18:15',
    status: i === 6 ? 'On Leave' : 'Present',
    notes: 'Daily demonstration attendance log.',
  }));

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'lv-1',
      employeeId: employees[6].id,
      employeeName: employees[6].name,
      type: 'Casual Leave',
      startDate: addDays(now, 0),
      endDate: addDays(now, 2),
      days: 3,
      reason: 'Personal travel (Demo)',
      status: 'Approved',
    },
    {
      id: 'lv-2',
      employeeId: employees[3].id,
      employeeName: employees[3].name,
      type: 'Sick Leave',
      startDate: addDays(now, 4),
      endDate: addDays(now, 4),
      days: 1,
      reason: 'Medical appointment (Demo)',
      status: 'Pending',
    },
  ];

  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const payroll: PayrollRecord[] = employees.slice(0, 8).map((e, i) => {
    const gross = e.basicSalary + e.allowances + (i % 2 === 0 ? 3000 : 0);
    const ded = 1800;
    return {
      id: `pr-${i + 1}`,
      employeeId: e.id,
      employeeName: e.name,
      month: currentMonth,
      basicSalary: e.basicSalary,
      allowances: e.allowances,
      incentives: i % 2 === 0 ? 3000 : 0,
      deductions: ded,
      grossPay: gross,
      netPay: gross - ded,
      status: i < 4 ? 'Paid — Demo' : 'Approved',
    };
  });

  const feedback: ClientFeedback[] = Array.from({ length: 6 }, (_, i) => ({
    id: `fb-${i + 1}`,
    clientId: clients[i].id,
    clientName: clients[i].name,
    projectId: projects[i].id,
    projectTitle: projects[i].title,
    category: ['Gallery Presentation', 'Photography Style', 'Album Design', 'Editing Experience', 'Booking Experience', 'Overall Service'][i],
    rating: i === 2 ? 4 : 5,
    text: 'Fictional demonstration review praising the seamless gallery preview, clear schedule communication, and curated editorial album layout.',
    assignedTo: teamMembers[11].name,
    resolutionNotes: i >= 2 ? 'Acknowledged and logged.' : '',
    resolved: i >= 2,
    createdAt: addDays(now, -i * 2),
  }));

  const notifications: AppNotification[] = [
    { id: 'nt-1', title: 'Shoot Scheduled Today', message: `${projects[0].title} starts at 07:00 at ${projects[0].location}.`, category: 'Shoots', severity: 'info', route: '/calendar', read: false, createdAt: now.toISOString() },
    { id: 'nt-2', title: 'Equipment Return Overdue', message: `${equipmentReservations[2].equipmentName} assigned to ${equipmentReservations[2].assignedTo} is overdue.`, category: 'Equipment', severity: 'danger', route: '/equipment', read: false, createdAt: addDays(now, -1) },
    { id: 'nt-3', title: 'Album Proof Awaiting Review', message: `${albums[0].refNo} for ${albums[0].clientName} is ready for client preview.`, category: 'Albums', severity: 'warning', route: '/album-proofs', read: false, createdAt: addDays(now, -1) },
    { id: 'nt-4', title: 'Gallery Comment Received', message: `New local review comment on ${galleries[0].name}.`, category: 'Galleries', severity: 'info', route: '/galleries', read: false, createdAt: addDays(now, -2) },
    { id: 'nt-5', title: 'Outstanding Invoice Due', message: `${invoices[4].refNo} balance pending from ${invoices[4].clientName}.`, category: 'Finance', severity: 'warning', route: '/invoices', read: true, createdAt: addDays(now, -3) },
  ];

  const activityLogs: ActivityLog[] = [
    { id: 'al-1', timestamp: now.toISOString(), module: 'System', branchId: 'br-erode', action: 'Seed Initialized', reference: 'DEMO-INIT', user: 'System', description: 'LEO Studio CRM initialized with fictional demonstration records.' },
    { id: 'al-2', timestamp: addDays(now, -1), module: 'Galleries', branchId: 'br-erode', action: 'Gallery Published', reference: galleries[0].refNo, user: 'Karthikeya Vel', description: `Opened ${galleries[0].name} for local client preview.` },
    { id: 'al-3', timestamp: addDays(now, -2), module: 'Albums', branchId: 'br-cbe', action: 'Proof Generated', reference: albums[0].refNo, user: 'Pavani Reddy', description: 'Generated 4-spread editorial album proof v1.' },
    { id: 'al-4', timestamp: addDays(now, -3), module: 'Finance', branchId: 'br-erode', action: 'Payment Recorded', reference: payments[0]?.refNo || 'RCT-DEMO', user: 'Prakash Verma', description: 'Recorded simulated advance payment allocation.' },
  ];

  const settings: AppSettings = {
    id: 'app-settings',
    defaultGalleryLayout: 'Editorial Masonry',
    defaultSelectionLimit: 25,
    defaultWatermarkText: 'LEO STUDIO · DEMO PREVIEW',
    defaultWatermarkEnabled: true,
    defaultDownloadsEnabled: true,
    maxUploadSizeMB: 15,
    maxUploadCount: 30,
    thumbnailSize: 480,
    defaultTaxRate: 18,
    defaultDepositPercent: 35,
    compactTables: false,
    activeUserName: 'Balasubramanian (Demo Admin)',
    activeRole: 'Super Administrator',
    dateFormat: 'DD/MM/YYYY',
  };

  const counters: ReferenceCounter[] = [
    { key: 'lead', prefix: 'LEAD', year, current: leads.length, padLength: 6 },
    { key: 'client', prefix: 'CLT', year, current: clients.length, padLength: 6 },
    { key: 'quotation', prefix: 'QUO', year, current: quotations.length, padLength: 5 },
    { key: 'booking', prefix: 'BK', year, current: bookings.length, padLength: 5 },
    { key: 'project', prefix: 'PRJ', year, current: projects.length, padLength: 5 },
    { key: 'shoot', prefix: 'SHOOT', year, current: shootSessions.length, padLength: 5 },
    { key: 'equipment', prefix: 'EQP', year, current: equipment.length, padLength: 5 },
    { key: 'mediaCollection', prefix: 'MED', year, current: mediaCollections.length, padLength: 5 },
    { key: 'gallery', prefix: 'GAL', year, current: galleries.length, padLength: 5 },
    { key: 'selection', prefix: 'SEL', year, current: galleries.length, padLength: 5 },
    { key: 'album', prefix: 'ALB', year, current: albums.length, padLength: 5 },
    { key: 'proof', prefix: 'PROOF', year, current: albums.length, padLength: 5 },
    { key: 'print', prefix: 'PRINT', year, current: printOrders.length, padLength: 5 },
    { key: 'invoice', prefix: 'INV', year, current: invoices.length, padLength: 5 },
    { key: 'receipt', prefix: 'RCT', year, current: payments.length, padLength: 5 },
    { key: 'expense', prefix: 'EXP', year, current: expenses.length, padLength: 5 },
    { key: 'vendor', prefix: 'VND', year, current: vendors.length, padLength: 5 },
    { key: 'workOrder', prefix: 'WO', year, current: vendorWorkOrders.length, padLength: 5 },
    { key: 'employee', prefix: 'EMP', year, current: employees.length, padLength: 5 },
    { key: 'refund', prefix: 'REF', year, current: refunds.length, padLength: 5 },
  ];

  await db.transaction('rw', db.tables, async () => {
    if (force) {
      await Promise.all(db.tables.map((t) => t.clear()));
    }
    await db.studioProfile.put(studioProfile);
    await db.branches.bulkPut(branches);
    await db.counters.bulkPut(counters);
    await db.packages.bulkPut(packages);
    await db.teamMembers.bulkPut(teamMembers);
    await db.studioSpaces.bulkPut(studioSpaces);
    await db.equipment.bulkPut(equipment);
    await db.clients.bulkPut(clients);
    await db.leads.bulkPut(leads);
    await db.consultations.bulkPut(consultations);
    await db.quotations.bulkPut(quotations);
    await db.bookings.bulkPut(bookings);
    await db.projects.bulkPut(projects);
    await db.shootSessions.bulkPut(shootSessions);
    await db.shotLists.bulkPut(shotLists);
    await db.mediaCollections.bulkPut(mediaCollections);
    await db.mediaAssets.bulkPut(mediaAssets);
    await db.editingTasks.bulkPut(editingTasks);
    await db.videoDeliverables.bulkPut(videoDeliverables);
    await db.galleries.bulkPut(galleries);
    await db.galleryComments.bulkPut(galleryComments);
    await db.albums.bulkPut(albums);
    await db.printOrders.bulkPut(printOrders);
    await db.deliverables.bulkPut(deliverables);
    await db.equipmentReservations.bulkPut(equipmentReservations);
    await db.maintenance.bulkPut(maintenance);
    await db.vendors.bulkPut(vendors);
    await db.vendorWorkOrders.bulkPut(vendorWorkOrders);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.expenses.bulkPut(expenses);
    await db.refunds.bulkPut(refunds);
    await db.employees.bulkPut(employees);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payroll.bulkPut(payroll);
    await db.feedback.bulkPut(feedback);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
    await db.settings.put(settings);
  });

  // Also ensure BRANDING reference is retained
  void BRANDING;
}
