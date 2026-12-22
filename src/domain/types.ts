import type { PhotographyCategory, UserRole } from './constants';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  isPrimary: boolean;
  active: boolean;
}

export interface StudioProfile {
  id: string;
  studioName: string;
  businessType: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  documentDisplayName: string;
  taxLabel: string;
  defaultTaxRate: number;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  cancellationPolicy: string;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  year: number;
  current: number;
  padLength: number;
}

export interface Lead {
  id: string;
  refNo: string;
  clientName: string;
  phone: string;
  email: string;
  city: string;
  branchId: string;
  photographyType: PhotographyCategory;
  eventDate: string;
  location: string;
  estimatedBudget: number;
  photoRequirements: string;
  videoRequirements: string;
  albumRequirements: string;
  source: string;
  assignedConsultant: string;
  followUpDate: string;
  status: string;
  pipelineStage: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  notes: string;
  lostReason?: string;
  clientId?: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  refNo: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  branchId: string;
  preferredCategory: PhotographyCategory;
  preferredLanguage: string;
  assignedConsultant: string;
  clientType:
    | 'Individual'
    | 'Couple'
    | 'Family'
    | 'Wedding Client'
    | 'Commercial Client'
    | 'Corporate Client'
    | 'Event Organizer'
    | 'Repeat Client'
    | 'Creative Agency';
  notes: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Consultation {
  id: string;
  refNo: string;
  clientId: string;
  clientName: string;
  leadId?: string;
  branchId: string;
  consultationDate: string;
  assignedConsultant: string;
  mode: 'In-Studio' | 'Video Call — Demo' | 'Phone — Demo' | 'On-Location';
  category: PhotographyCategory;
  eventDate: string;
  location: string;
  participants: number;
  preferredStyle: string;
  teamRequirements: string;
  videoRequirements: string;
  albumPreferences: string;
  expectedDeliverables: string;
  deliveryDeadline: string;
  approxBudget: number;
  followUpDate: string;
  status: 'Scheduled' | 'Completed' | 'Approved Scope' | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface PhotographyPackage {
  id: string;
  code: string;
  name: string;
  category: PhotographyCategory;
  description: string;
  durationHours: number;
  photographers: number;
  cinematographers: number;
  estimatedImages: number;
  editedImages: number;
  videoDeliverables: string;
  albumIncluded: boolean;
  albumDetails: string;
  printIncluded: boolean;
  printDetails: string;
  deliveryDays: number;
  basePrice: number;
  additionalHourRate: number;
  inclusions: string[];
  exclusions: string[];
  active: boolean;
  createdAt: string;
}

export interface QuotationItem {
  id: string;
  label: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface Quotation {
  id: string;
  refNo: string;
  version: number;
  clientId: string;
  clientName: string;
  leadId?: string;
  branchId: string;
  packageId: string;
  packageName: string;
  category: PhotographyCategory;
  shootDate: string;
  shootDays: number;
  items: QuotationItem[];
  subtotal: number;
  discountTotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  depositRequired: number;
  validUntil: string;
  deliverySchedule: string;
  terms: string;
  status:
    | 'Draft'
    | 'Internal Review'
    | 'Approved'
    | 'Shared — Demo'
    | 'Revision Requested'
    | 'Accepted — Demo'
    | 'Declined'
    | 'Expired'
    | 'Converted to Booking';
  bookingId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  refNo: string;
  clientId: string;
  clientName: string;
  quotationId?: string;
  branchId: string;
  packageId: string;
  packageName: string;
  category: PhotographyCategory;
  bookingDate: string;
  shootStartDate: string;
  shootEndDate: string;
  location: string;
  assignedPhotographerId?: string;
  assignedPhotographerName: string;
  assignedCinematographerId?: string;
  assignedCinematographerName?: string;
  studioSpaceId?: string;
  studioSpaceName?: string;
  deliverablesSummary: string;
  deliveryDeadline: string;
  agreedAmount: number;
  depositAmount: number;
  paidAmount: number;
  status:
    | 'Draft'
    | 'Pending Confirmation'
    | 'Pending Deposit'
    | 'Confirmed'
    | 'Shoot Scheduled'
    | 'Shoot Recorded Complete'
    | 'Post-production'
    | 'Delivery Pending'
    | 'Completed'
    | 'Cancelled';
  projectId?: string;
  notes: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PhotographyProject {
  id: string;
  refNo: string;
  title: string;
  clientId: string;
  clientName: string;
  bookingId?: string;
  branchId: string;
  category: PhotographyCategory;
  coverUrl: string;
  shootStartDate: string;
  shootEndDate: string;
  deliveryDeadline: string;
  location: string;
  leadPhotographer: string;
  assignedTeam: string[];
  projectManager: string;
  packageScope: string;
  status: string;
  editingProgress: number;
  galleryStatus: string;
  albumStatus: string;
  notes: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShootSession {
  id: string;
  refNo: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  branchId: string;
  category: PhotographyCategory;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  setupMinutes: number;
  travelMinutes: number;
  location: string;
  studioSpaceId?: string;
  studioSpaceName?: string;
  photographerId?: string;
  photographerName: string;
  cinematographerId?: string;
  cinematographerName?: string;
  equipmentSummary: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes: string;
}

export interface ShotListItem {
  id: string;
  projectId: string;
  projectTitle: string;
  shootSessionId?: string;
  category: string;
  description: string;
  assignedPhotographer: string;
  orderIndex: number;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Planned' | 'Assigned' | 'Recorded Captured' | 'Review Required' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface TeamMember {
  id: string;
  refNo: string;
  name: string;
  role: string;
  specialization: string;
  experience: string;
  branchId: string;
  availability: 'Available' | 'On Shoot' | 'Editing' | 'On Leave';
  categories: PhotographyCategory[];
  employmentType: 'Full-time' | 'Freelance' | 'Contract';
  projectFee: number;
  phone: string;
  email: string;
  rating: number;
  notes: string;
}

export interface StudioSpace {
  id: string;
  code: string;
  name: string;
  type:
    | 'Main Photography Studio'
    | 'Portrait Studio'
    | 'Product Photography Studio'
    | 'Creative Set'
    | 'Editing Room'
    | 'Client Consultation Room';
  branchId: string;
  capacity: number;
  facilities: string[];
  workingHours: string;
  hourlyRate: number;
  status: 'Available' | 'Occupied' | 'Maintenance';
}

export interface EquipmentItem {
  id: string;
  assetId: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serialRef: string;
  purchaseDate: string;
  purchaseCost: number;
  ownershipType: 'Owned' | 'Leased' | 'Rental Partner';
  branchId: string;
  storageLocation: string;
  rentalRate: number;
  quantity: number;
  maintenanceDueDate: string;
  conditionNotes: string;
  status:
    | 'Available'
    | 'Reserved'
    | 'Issued'
    | 'In Use'
    | 'Return Pending'
    | 'Maintenance'
    | 'Out of Service'
    | 'Retired';
}

export interface EquipmentReservation {
  id: string;
  projectId: string;
  projectTitle: string;
  shootSessionId?: string;
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  assignedTo: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  returnDeadline: string;
  status: 'Reserved' | 'Issued' | 'Returned' | 'Overdue' | 'Cancelled';
  conditionOnReturn?: string;
  notes: string;
}

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  category: string;
  issueDescription: string;
  provider: string;
  scheduledDate: string;
  expectedCompletion: string;
  cost: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface MediaAsset {
  id: string;
  assetId: string;
  projectId: string;
  projectTitle: string;
  collectionId: string;
  collectionName: string;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  /** URL for seeded demo SVG/image or data URL fallback; local uploads use blobId */
  url?: string;
  thumbnailUrl?: string;
  isLocalBlob?: boolean;
  blobId?: string;
  tags: string[];
  rating: number;
  favorite: boolean;
  editingStage: string;
  sourceRights: string;
  category: PhotographyCategory;
  caption?: string;
  archived?: boolean;
  importedAt: string;
}

export interface MediaBlobRecord {
  id: string;
  blob: Blob;
  thumbnailBlob?: Blob;
  mimeType: string;
  filename: string;
  createdAt: string;
}

export interface MediaCollection {
  id: string;
  refNo: string;
  projectId: string;
  projectTitle: string;
  name: string;
  category: PhotographyCategory;
  coverUrl: string;
  description: string;
  itemCount: number;
  createdAt: string;
}

export interface MediaVersion {
  id: string;
  mediaAssetId: string;
  filename: string;
  versionNumber: number;
  editorName: string;
  description: string;
  previewUrl?: string;
  blobId?: string;
  status: 'Submitted' | 'Revision Requested' | 'Approved — Demo' | 'Archived';
  reviewerNotes: string;
  submittedAt: string;
}

export interface EditingTask {
  id: string;
  projectId: string;
  projectTitle: string;
  collectionName: string;
  assignedEditor: string;
  editingType: 'Culling' | 'Colour Correction' | 'Skin Retouching' | 'Fine Art Edit' | 'Album Prep';
  imageCount: number;
  completedCount: number;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedDate: string;
  dueDate: string;
  status: string;
  notes: string;
}

export interface VideoDeliverable {
  id: string;
  projectId: string;
  projectTitle: string;
  type:
    | 'Wedding Highlight Film'
    | 'Cinematic Teaser'
    | 'Traditional Wedding Video'
    | 'Social Media Reel'
    | 'Corporate Event Highlight'
    | 'Product Promotional Video';
  assignedEditor: string;
  expectedDuration: string;
  dueDate: string;
  versionNumber: number;
  status:
    | 'Planned'
    | 'Footage Recorded'
    | 'Editing Assigned'
    | 'Editing'
    | 'Review Pending'
    | 'Revision Requested'
    | 'Approved — Demo'
    | 'Ready for Delivery'
    | 'Delivered — Demo';
  notes: string;
}

export interface GalleryCollection {
  id: string;
  refNo: string;
  name: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectTitle: string;
  branchId: string;
  type: string;
  coverUrl: string;
  description: string;
  collectionDate: string;
  mediaIds: string[];
  sections: { id: string; title: string; mediaIds: string[] }[];
  layout:
    | 'Editorial Masonry'
    | 'Clean Grid'
    | 'Full-width Featured Image'
    | 'Collection-based Gallery'
    | 'Compact Thumbnail Grid';
  selectionEnabled: boolean;
  selectionLimit: number;
  commentsEnabled: boolean;
  downloadEnabled: boolean;
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkPosition: 'bottom-right' | 'center' | 'bottom-left' | 'tiled';
  status: string;
  favoriteMediaIds: string[];
  selectedMediaIds: string[];
  selectionStatus:
    | 'Not Started'
    | 'Selection in Progress'
    | 'Submitted — Demo'
    | 'Revision Requested'
    | 'Approved — Demo'
    | 'Locked'
    | 'Closed';
  selectionVersions: { version: number; submittedAt: string; mediaIds: string[]; note: string }[];
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryComment {
  id: string;
  galleryId: string;
  mediaId: string;
  mediaFilename: string;
  reviewerName: string;
  category:
    | 'Crop Request'
    | 'Colour Adjustment Request'
    | 'Retouching Request'
    | 'Image Selection Question'
    | 'Album Placement Request'
    | 'General Feedback';
  text: string;
  resolved: boolean;
  linkedTaskId?: string;
  createdAt: string;
}

export interface AlbumElement {
  id: string;
  type: 'image' | 'text';
  mediaId?: string;
  imageUrl?: string;
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
}

export interface AlbumPage {
  id: string;
  pageNumber: number;
  title: string;
  template: 'Single Hero' | 'Two Split' | 'Three Editorial' | 'Four Grid' | 'Text & Portrait' | 'Blank';
  background: string;
  elements: AlbumElement[];
}

export interface AlbumOrder {
  id: string;
  refNo: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectTitle: string;
  galleryId: string;
  albumType: string;
  size: string;
  pageCount: number;
  coverStyle: string;
  paperType: string;
  selectedMediaIds: string[];
  assignedDesigner: string;
  vendorId?: string;
  vendorName: string;
  agreedPrice: number;
  designDeadline: string;
  deliveryDate: string;
  status: string;
  pages: AlbumPage[];
  proofVersion: number;
  proofStatus:
    | 'Draft'
    | 'Internal Review'
    | 'Client Preview Ready'
    | 'Revision Requested'
    | 'Approved — Demo'
    | 'Locked for Print Simulation'
    | 'Archived';
  proofComments: { id: string; pageNumber: number; reviewer: string; text: string; resolved: boolean; createdAt: string }[];
  printOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrintOrder {
  id: string;
  refNo: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  albumOrderId?: string;
  productType: string;
  size: string;
  quantity: number;
  material: string;
  vendorId?: string;
  vendorName: string;
  agreedCost: number;
  expectedDeliveryDate: string;
  status:
    | 'Draft'
    | 'Order Prepared'
    | 'Submitted — Demo'
    | 'Production Status Recorded'
    | 'Received'
    | 'Quality Notes Pending'
    | 'Completed'
    | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface Deliverable {
  id: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  category: string;
  quantity: number;
  dueDate: string;
  assignedTo: string;
  deliveryMethod: 'Digital Gallery — Demo' | 'ZIP Download — Local' | 'Physical Handover — Demo' | 'Courier — Demo';
  status:
    | 'Planned'
    | 'In Production'
    | 'Review Pending'
    | 'Revision Requested'
    | 'Ready'
    | 'Delivered — Demo'
    | 'Accepted — Demo'
    | 'Archived';
  notes: string;
}

export interface Vendor {
  id: string;
  refNo: string;
  name: string;
  category: string;
  city: string;
  services: string;
  phone: string;
  email: string;
  standardRate: number;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
  notes: string;
}

export interface VendorWorkOrder {
  id: string;
  refNo: string;
  projectId?: string;
  projectTitle?: string;
  vendorId: string;
  vendorName: string;
  category: string;
  description: string;
  quantity: number;
  agreedCost: number;
  paidAmount: number;
  scheduledDate: string;
  dueDate: string;
  status:
    | 'Draft'
    | 'Assigned'
    | 'Confirmation Pending'
    | 'Confirmed — Demo'
    | 'In Progress'
    | 'Completion Recorded'
    | 'Payment Pending'
    | 'Closed'
    | 'Cancelled';
  notes: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface Invoice {
  id: string;
  refNo: string;
  clientId: string;
  clientName: string;
  projectId?: string;
  projectTitle?: string;
  bookingId?: string;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  taxRate: number;
  subtotal: number;
  discountTotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  creditedAmount: number;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Credited';
  paymentTerms: string;
  notes: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  refNo: string;
  clientId: string;
  clientName: string;
  bookingId?: string;
  projectId?: string;
  projectTitle?: string;
  invoiceId?: string;
  invoiceRef?: string;
  branchId: string;
  milestone:
    | 'Booking Advance'
    | 'Pre-shoot Payment'
    | 'Shoot Completion Payment'
    | 'Gallery Delivery Payment'
    | 'Album Approval Payment'
    | 'Final Settlement';
  amount: number;
  paymentDate: string;
  method: string;
  transactionRef: string;
  notes: string;
}

export interface ExpenseRecord {
  id: string;
  refNo: string;
  projectId?: string;
  projectTitle?: string;
  branchId: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  payee: string;
  vendorId?: string;
  method: string;
  status: 'Pending' | 'Approved' | 'Paid' | 'Rejected';
  notes: string;
}

export interface RefundRecord {
  id: string;
  refNo: string;
  bookingId?: string;
  clientName: string;
  cancellationDate: string;
  reason: string;
  recordedPaid: number;
  approvedCharges: number;
  eligibleRefund: number;
  refundedAmount: number;
  status: 'Pending Review' | 'Approved — Demo' | 'Processed — Demo' | 'Rejected';
  notes: string;
}

export interface Employee {
  id: string;
  refNo: string;
  name: string;
  designation: string;
  department: string;
  branchId: string;
  employmentType: 'Full-time' | 'Part-time' | 'Freelance';
  joiningDate: string;
  phone: string;
  email: string;
  basicSalary: number;
  allowances: number;
  projectFee: number;
  active: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  shift: 'Morning' | 'General' | 'Evening' | 'Shoot Duty';
  checkIn: string;
  checkOut: string;
  status: 'Present' | 'Half Day' | 'On Leave' | 'Absent' | 'Remote';
  notes: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Comp Off';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  basicSalary: number;
  allowances: number;
  incentives: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  status: 'Draft' | 'Approved' | 'Paid — Demo';
}

export interface ClientFeedback {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectTitle: string;
  category: string;
  rating: number;
  text: string;
  assignedTo: string;
  resolutionNotes: string;
  resolved: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  route: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  module: string;
  branchId: string;
  action: string;
  reference: string;
  user: string;
  description: string;
}

export interface AppSettings {
  id: string;
  defaultGalleryLayout: GalleryCollection['layout'];
  defaultSelectionLimit: number;
  defaultWatermarkText: string;
  defaultWatermarkEnabled: boolean;
  defaultDownloadsEnabled: boolean;
  maxUploadSizeMB: number;
  maxUploadCount: number;
  thumbnailSize: number;
  defaultTaxRate: number;
  defaultDepositPercent: number;
  compactTables: boolean;
  activeUserName: string;
  activeRole: UserRole;
  dateFormat: string;
}
