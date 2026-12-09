import type { CategorySlug } from "./constants";

export interface Publication {
  id: number;
  title: string;
  slug: string;
  category: CategorySlug;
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
