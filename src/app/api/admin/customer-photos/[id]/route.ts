import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminServerClient, verifyAdminRequest } from "@/lib/supabase/server";
import type { UpdateCustomerPhotoPayload } from "@/lib/customer-photos/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/customer-photos/[id]
 * Updates caption, alt_text, is_published, or display_order.
 * Protected by verifyAdminRequest.
 */
export async function PATCH(request: Request, { params }: RouteParams) {
  await headers();
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "Missing photo ID" }, { status: 400 });
  }

  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: auth.status });
  }

  const adminClient = createAdminServerClient(auth.accessToken);
  if (!adminClient) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 503 });
  }

  try {
    const body = (await request.json()) as UpdateCustomerPhotoPayload;
    const updates: Record<string, unknown> = {};

    if (body.caption !== undefined) {
      const cleanCaption = typeof body.caption === "string" ? body.caption.trim().slice(0, 160) : null;
      updates.caption = cleanCaption || null;
      if (body.alt_text === undefined) {
        updates.alt_text = cleanCaption || "Real customer nail design at Shore Nails";
      }
    }

    if (body.alt_text !== undefined) {
      const cleanAlt = typeof body.alt_text === "string" ? body.alt_text.trim().slice(0, 250) : null;
      updates.alt_text = cleanAlt || "Real customer nail design at Shore Nails";
    }

    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
    }

    if (typeof body.display_order === "number") {
      updates.display_order = body.display_order;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid update fields provided." }, { status: 400 });
    }

    const { data: updated, error } = await adminClient
      .from("customer_photos")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Customer photo updated successfully.",
      photo: updated,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update customer photo";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/customer-photos/[id]
 * Deletes photo record from database and removes the file from Supabase Storage.
 * Protected by verifyAdminRequest.
 */
export async function DELETE(request: Request, { params }: RouteParams) {
  await headers();
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "Missing photo ID" }, { status: 400 });
  }

  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: auth.status });
  }

  const adminClient = createAdminServerClient(auth.accessToken);
  if (!adminClient) {
    return NextResponse.json({ error: "Database client unavailable" }, { status: 503 });
  }

  try {
    const { data: existing, error: fetchError } = await adminClient
      .from("customer_photos")
      .select("id, storage_path")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Customer photo not found." }, { status: 404 });
    }

    if (existing.storage_path) {
      await adminClient.storage.from("gallery").remove([existing.storage_path]);
    }

    const { error: deleteError } = await adminClient
      .from("customer_photos")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Customer photo deleted.",
      deletedId: id,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete customer photo";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
