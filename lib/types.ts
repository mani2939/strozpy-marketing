export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  price: string;
  images: string[];
  url: string;
};

export type MediaKind = "image" | "video";

export type JobRef = {
  provider: string;
  kind: MediaKind;
  id: string;
  statusUrl?: string;
  responseUrl?: string;
};

export type JobResult =
  | { state: "pending" }
  | { state: "done"; url: string }
  | { state: "failed"; error: string };

export type PostStatus =
  | "generating" // waiting on image/video jobs
  | "awaiting_approval" // media ready, waiting for a human
  | "approved" // will publish on next poll
  | "published"
  | "rejected"
  | "failed";

export type Post = {
  id: string;
  brandId: string;
  createdAt: string;
  productId: string;
  productTitle: string;
  productUrl: string;
  sourceImage: string;
  caption: string;
  imagePrompt: string;
  videoPrompt: string;
  imageJob?: JobRef;
  videoJob?: JobRef;
  imageUrl?: string; // final, re-hosted on Vercel Blob
  videoUrl?: string;
  providerLog: string[];
  status: PostStatus;
  results: { instagram?: string; tiktok?: string };
  errors: string[];
};
