/**
 * Publicly consumable customer photo item for the homepage carousel and viewer.
 */
export interface PublicCustomerPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string | null;
  width: number;
  height: number;
  createdAt?: string;
}

/**
 * Response for public GET /api/customer-photos.
 */
export interface PublicCustomerPhotosResponse {
  configured: boolean;
  photos: PublicCustomerPhoto[];
  totalCount: number;
}

/**
 * Admin customer photo record from Supabase `customer_photos` table.
 */
export interface AdminCustomerPhoto {
  id: string;
  storage_path: string;
  image_url: string;
  caption: string | null;
  alt_text: string | null;
  width: number;
  height: number;
  file_size: number | null;
  mime_type: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Summary counters for Customer Photos Management in Admin.
 */
export interface AdminCustomerPhotosSummary {
  totalPhotos: number;
  publishedCount: number;
  hiddenCount: number;
}

/**
 * Response for admin GET /api/admin/customer-photos.
 */
export interface AdminCustomerPhotosResponse {
  configured: boolean;
  needsMigration?: boolean;
  error?: string;
  photos: AdminCustomerPhoto[];
  summary: AdminCustomerPhotosSummary;
}

/**
 * Payload for PATCH /api/admin/customer-photos/[id].
 */
export interface UpdateCustomerPhotoPayload {
  caption?: string | null;
  alt_text?: string | null;
  is_published?: boolean;
  display_order?: number;
}
