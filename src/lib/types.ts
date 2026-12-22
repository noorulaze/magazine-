import type { CategorySlug, LegacyCategorySlug } from "./constants";

export interface Publication {
  id: number;
  title: string;
  slug: string;
  category: CategorySlug | LegacyCategorySlug;
  excerpt: string;
  contentHtml: string;
  coverImage: string;
  authorName: string;
  tags: string[];
  status: "draft" | "published";
  featured: boolean;
  heroFeatured: boolean;
  readingMinutes: number;
  bookId: number | null;
  publishedAt: string;
  notificationSentAt?: string | null;
  notificationCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Book {
  id: number;
  title: string;
  slug: string;
  author: string;
  shortDescription: string;
  fullDescription: string;
  coverImage: string;
  publicationYear: string;
  publisher: string;
  pagesCount: string;
  edition: string;
  isbn: string;
  toc: string[];
  featured: boolean;
  status: "draft" | "published";
  publishedAt: string;
  notificationSentAt?: string | null;
  notificationCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScholarMilestone {
  year: string;
  title: string;
  description: string;
}

export interface ScholarProfile {
  id: number;
  name: string;
  title: string;
  tagline: string;
  portraitUrl: string;
  shortBio: string;
  education: string;
  literaryContributions: string;
  intellectualJourney: string;
  milestones: ScholarMilestone[];
  socialX: string;
  socialInstagram: string;
  socialFacebook: string;
  socialTelegram: string;
  contactEmail: string;
  updatedAt: string;
}

export interface SessionUser {
  userId: number;
  email: string;
  name: string;
  role: string;
}

export type SubscriberStatus = "active" | "unsubscribed";

export interface Subscriber {
  id: number;
  email: string;
  status: SubscriberStatus;
  subscribedAt: string;
  unsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberCounts {
  total: number;
  active: number;
  unsubscribed: number;
}

export type ContactMessageStatus = "new" | "read" | "archived";

export interface ContactMessage {
  id: number;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageCounts {
  total: number;
  newCount: number;
  readCount: number;
  archivedCount: number;
}

export interface NotificationCampaign {
  id: number;
  itemType: "publication" | "book";
  itemId: number;
  itemTitle: string;
  itemSlug: string;
  category: string;
  provider: string;
  status: "sent" | "partial" | "failed" | "skipped";
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  errorSummary: string;
  createdAt: string;
}

export interface AdminStats {
  totalPubs: number;
  publishedPubs: number;
  draftPubs: number;
  featuredPubs: number;
  totalBooks: number;
  publishedBooks: number;
  totalResearch: number;
  subscribers: number;
  subscribersActive: number;
  subscribersUnsubscribed: number;
  contactMessagesTotal?: number;
  contactMessagesNew?: number;
}

export interface InfrastructureStatus {
  databaseEngine: "postgres" | "sqlite" | "ephemeral_fallback";
  databaseProvider: "supabase" | "postgres" | "sqlite" | "none";
  databaseDurable: boolean;
  supabaseStorageConfigured: boolean;
  blobConfigured: boolean;
  emailProviderConfigured: boolean;
  emailProviderMode?: "disabled" | "gmail_smtp" | "resend";
  sessionSecretConfigured: boolean;
  customAdminPasswordConfigured: boolean;
}
