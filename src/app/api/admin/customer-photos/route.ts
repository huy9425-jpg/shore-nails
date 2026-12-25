import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminServerClient, verifyAdminRequest } from "@/lib/supabase/server";
import type {
  AdminCustomerPhoto,
  AdminCustomerPhotosResponse,
  AdminCustomerPhotosSummary,
} from "@/lib/customer-photos/types";

/**
 * GET /api/admin/customer-photos
 * Returns all customer photos (both published and hidden/draft) for admin management.
 * Protected by verifyAdminRequest.
 */
export async function GET(request: Request) {
  await headers();

  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: auth.status });
  }

  const adminClient = createAdminServerClient(auth.accessToken);
  if (!adminClient) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 503 });
  }

  try {
    const { data: rows, error } = await adminClient
      .from("customer_photos")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      if (error.code === "42P01" || error.message?.includes("does not exist")) {
        return NextResponse.json({
          configured: false,
          needsMigration: true,
          error: "The customer_photos table does not exist in Supabase yet. Please run the SQL migration.",
          photos: [],
          summary: {
            totalPhotos: 0,
            publishedCount: 0,
            hiddenCount: 0,
          },
        });
      }
      throw error;
    }

    const photos: AdminCustomerPhoto[] = (rows ?? []).map((row) => ({
      id: String(row.id),
      storage_path: String(row.storage_path),
      image_url: String(row.image_url),
      caption: row.caption ? String(row.caption) : null,
      alt_text: row.alt_text ? String(row.alt_text) : null,
      width: Number(row.width || 1200),
      height: Number(row.height || 1200),
      file_size: row.file_size ? Number(row.file_size) : null,
      mime_type: row.mime_type ? String(row.mime_type) : "image/webp",
      display_order: Number(row.display_order || 0),
      is_published: Boolean(row.is_published),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    }));

    const publishedCount = photos.filter((p) => p.is_published).length;
    const summary: AdminCustomerPhotosSummary = {
      totalPhotos: photos.length,
      publishedCount,
      hiddenCount: photos.length - publishedCount,
    };

    const response: AdminCustomerPhotosResponse = {
      configured: true,
      photos,
      summary,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load customer photos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/admin/customer-photos
 * Uploads a real customer photo to Supabase Storage ('gallery' bucket under customer-photos/)
 * and inserts metadata into `customer_photos`. Defaults to `is_published: false` unless explicitly published.
 * Protected by verifyAdminRequest.
 */
export async function POST(request: Request) {
  await headers();

  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: auth.status });
  }

  const adminClient = createAdminServerClient(auth.accessToken);
  if (!adminClient) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 503 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawCaption = String(formData.get("caption") || "").trim();
    const caption = rawCaption ? rawCaption.slice(0, 160) : null;
    const altText = String(formData.get("alt_text") || caption || "Real customer nail design at Shore Nails")
      .trim()
      .slice(0, 250);
    // Default to false (hidden draft) until owner explicitly presses Publish
    const isPublished = formData.get("is_published") === "true";
    const width = Math.max(1, Number(formData.get("width") || 1200));
    const height = Math.max(1, Number(formData.get("height") || 1200));

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Please select an image file to upload." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "image/webp";

    const extension = mimeType.includes("webp")
      ? "webp"
      : mimeType.includes("png")
        ? "png"
        : "jpg";
    const randomSuffix = Math.random().toString(36).slice(2, 8);
    const storagePath = `customer-photos/${Date.now()}-${randomSuffix}.${extension}`;

    const { error: uploadError } = await adminClient.storage
      .from("gallery")
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 502 },
      );
    }

    const { data: urlData } = adminClient.storage
      .from("gallery")
      .getPublicUrl(storagePath);
    const imageUrl = urlData.publicUrl;

    const { data: inserted, error: insertError } = await adminClient
      .from("customer_photos")
      .insert({
        storage_path: storagePath,
        image_url: imageUrl,
        caption,
        alt_text: altText,
        width,
        height,
        file_size: buffer.length,
        mime_type: mimeType,
        is_published: isPublished,
        display_order: 0,
      })
      .select()
      .single();

    if (insertError) {
      await adminClient.storage.from("gallery").remove([storagePath]);
      return NextResponse.json(
        { error: `Database insert failed: ${insertError.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: isPublished
          ? "Customer photo uploaded and published."
          : "Customer photo uploaded as hidden preview. Press Publish when ready.",
        photo: inserted,
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to upload customer photo";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
