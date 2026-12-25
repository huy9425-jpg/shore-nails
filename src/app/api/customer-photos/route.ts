import fs from "fs";
import path from "path";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { staticCustomerPhotos } from "@/data/customerPhotos";
import { createAdminServerClient, createPublicServerClient, getSupabaseEnv } from "@/lib/supabase/server";
import type { PublicCustomerPhoto, PublicCustomerPhotosResponse } from "@/lib/customer-photos/types";

const ALLOWED_IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

/**
 * Reads all valid image files currently stored in `public/images/customer-photos/`
 * so any newly added local photos are automatically included alongside static metadata.
 */
function readLocalCustomerPhotos(): PublicCustomerPhoto[] {
  const staticBySrc = new Map(staticCustomerPhotos.map((p) => [p.src, p]));
  const dir = path.join(process.cwd(), "public", "images", "customer-photos");

  try {
    if (!fs.existsSync(dir)) return staticCustomerPhotos;
    const files = fs
      .readdirSync(dir)
      .filter((name) => ALLOWED_IMAGE_EXT.has(path.extname(name).toLowerCase()))
      .sort((a, b) => a.localeCompare(b));

    if (files.length === 0) return staticCustomerPhotos;

    return files.map((filename, index) => {
      const src = `/images/customer-photos/${filename}`;
      const existing = staticBySrc.get(src);
      if (existing) return existing;
      return {
        id: `customer-photo-local-${index + 1}`,
        src,
        alt: `Real customer nail design ${index + 1} at Shore Nails`,
        caption: null,
        width: 1536,
        height: 2048,
      };
    });
  } catch {
    return staticCustomerPhotos;
  }
}

/**
 * Deduplicates photos by `src` URL so static and database entries never duplicate.
 */
function mergeUniquePhotos(
  uploaded: PublicCustomerPhoto[],
  baseline: PublicCustomerPhoto[],
): PublicCustomerPhoto[] {
  const seen = new Set<string>();
  const result: PublicCustomerPhoto[] = [];

  for (const photo of [...uploaded, ...baseline]) {
    if (!photo.src || seen.has(photo.src)) continue;
    seen.add(photo.src);
    result.push(photo);
  }
  return result;
}

/**
 * Public GET /api/customer-photos
 * Returns all published real customer photos (uploaded published photos + local real photos).
 * Never exposes unpublished/draft photos.
 */
export async function GET() {
  await headers();

  const localBaseline = readLocalCustomerPhotos();
  const { isConfigured, serviceRoleKey } = getSupabaseEnv();

  if (!isConfigured) {
    const fallback: PublicCustomerPhotosResponse = {
      configured: false,
      photos: localBaseline,
      totalCount: localBaseline.length,
    };
    return NextResponse.json(fallback, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  try {
    const supabase = serviceRoleKey ? createAdminServerClient() : createPublicServerClient();
    let uploadedPhotos: PublicCustomerPhoto[] = [];

    if (supabase) {
      try {
        const { data: rows, error } = await supabase
          .from("customer_photos")
          .select("id, image_url, caption, alt_text, width, height, created_at, display_order")
          .eq("is_published", true)
          .order("display_order", { ascending: true })
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(rows)) {
          uploadedPhotos = rows.map((row) => {
            const caption = row.caption ? String(row.caption).trim() : null;
            return {
              id: String(row.id),
              src: String(row.image_url),
              alt: String(row.alt_text || caption || "Real customer nail design at Shore Nails"),
              caption,
              width: Number(row.width || 1200),
              height: Number(row.height || 1200),
              createdAt: String(row.created_at),
            };
          });
        }
      } catch {
        // Table may not exist yet; continue with local real customer photos
      }
    }

    const merged = mergeUniquePhotos(uploadedPhotos, localBaseline);

    const response: PublicCustomerPhotosResponse = {
      configured: true,
      photos: merged,
      totalCount: merged.length,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=59" },
    });
  } catch {
    const safeFallback: PublicCustomerPhotosResponse = {
      configured: false,
      photos: localBaseline,
      totalCount: localBaseline.length,
    };
    return NextResponse.json(safeFallback, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}
