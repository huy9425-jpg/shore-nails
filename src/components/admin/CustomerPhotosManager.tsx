"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Camera,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  AdminCustomerPhoto,
  AdminCustomerPhotosResponse,
  AdminCustomerPhotosSummary,
} from "@/lib/customer-photos/types";
import {
  optimizeGalleryImage,
  type OptimizedImageResult,
} from "@/lib/gallery/optimizer";

interface CustomerPhotosManagerProps {
  sessionToken: string;
}

interface QueuedCustomerPhoto {
  localId: string;
  optimized: OptimizedImageResult;
  caption: string;
  status: "ready" | "uploading" | "done" | "error";
  error?: string;
}

export function CustomerPhotosManager({
  sessionToken,
}: CustomerPhotosManagerProps) {
  const [photos, setPhotos] = useState<AdminCustomerPhoto[]>([]);
  const [summary, setSummary] = useState<AdminCustomerPhotosSummary>({
    totalPhotos: 0,
    publishedCount: 0,
    hiddenCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [needsMigration, setNeedsMigration] = useState<boolean>(false);

  // Upload queue (allows previewing & adding captions before uploading as hidden preview)
  const [uploadQueue, setUploadQueue] = useState<QueuedCustomerPhoto[]>([]);
  const [optimizingFiles, setOptimizingFiles] = useState<boolean>(false);
  const [uploadingQueue, setUploadingQueue] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Editing & Deletion state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCustomerPhoto | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const fetchCustomerPhotos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/customer-photos", {
        method: "GET",
        headers: { Authorization: `Bearer ${sessionToken}` },
        cache: "no-store",
      });
      const data = (await res.json()) as AdminCustomerPhotosResponse;

      if (!res.ok) {
        setError(data.error || "Failed to load customer photos.");
        return;
      }

      if (data.needsMigration) {
        setNeedsMigration(true);
        setError(data.error || "Database migration required.");
        return;
      }

      setNeedsMigration(false);
      setPhotos(data.photos || []);
      if (data.summary) setSummary(data.summary);
    } catch {
      setError("Network error while loading customer photos.");
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    let mounted = true;
    fetch("/api/admin/customer-photos", {
      method: "GET",
      headers: { Authorization: `Bearer ${sessionToken}` },
      cache: "no-store",
    })
      .then((res) => res.json() as Promise<AdminCustomerPhotosResponse>)
      .then((data) => {
        if (!mounted) return;
        if (data.needsMigration) {
          setNeedsMigration(true);
          setError(data.error || "Database migration required.");
          return;
        }
        if (data.error) {
          setError(data.error);
          return;
        }
        setNeedsMigration(false);
        setPhotos(data.photos || []);
        if (data.summary) setSummary(data.summary);
      })
      .catch(() => {
        if (mounted) setError("Network error while loading customer photos.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [sessionToken]);

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setOptimizingFiles(true);
    setError(null);

    const newItems: QueuedCustomerPhoto[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      try {
        // Canvas re-encoding optimizes to WebP and strips EXIF GPS/camera metadata
        const optimized = await optimizeGalleryImage(file);
        newItems.push({
          localId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          optimized,
          caption: "",
          status: "ready",
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Could not process image.";
        setError(msg);
      }
    }

    setUploadQueue((prev) => [...prev, ...newItems]);
    setOptimizingFiles(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeQueueItem = (localId: string) => {
    setUploadQueue((prev) => {
      const target = prev.find((item) => item.localId === localId);
      if (target) {
        URL.revokeObjectURL(target.optimized.previewUrl);
      }
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const updateQueueCaption = (localId: string, caption: string) => {
    setUploadQueue((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, caption } : item,
      ),
    );
  };

  /**
   * Uploads queued photos as HIDDEN previews (`is_published: false`).
   * New photos will NOT appear on the public homepage until the owner presses Publish.
   */
  const uploadAllAsPreview = async () => {
    if (uploadQueue.length === 0) return;
    setUploadingQueue(true);
    setError(null);

    let successCount = 0;

    for (const item of uploadQueue) {
      if (item.status === "done") continue;

      setUploadQueue((prev) =>
        prev.map((q) =>
          q.localId === item.localId
            ? { ...q, status: "uploading", error: undefined }
            : q,
        ),
      );

      try {
        const formData = new FormData();
        formData.append("file", item.optimized.file);
        formData.append("caption", item.caption.trim());
        formData.append("width", String(item.optimized.width));
        formData.append("height", String(item.optimized.height));
        formData.append("is_published", "false");

        const res = await fetch("/api/admin/customer-photos", {
          method: "POST",
          headers: { Authorization: `Bearer ${sessionToken}` },
          body: formData,
        });

        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(data.error || "Upload failed");
        }

        successCount++;
        URL.revokeObjectURL(item.optimized.previewUrl);
        setUploadQueue((prev) =>
          prev.filter((q) => q.localId !== item.localId),
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.localId === item.localId
              ? { ...q, status: "error", error: msg }
              : q,
          ),
        );
      }
    }

    setUploadingQueue(false);
    if (successCount > 0) {
      setNotice(
        `Uploaded ${successCount} photo${successCount > 1 ? "s" : ""} as hidden preview. Press "Publish" on any photo to show it on the website.`,
      );
      await fetchCustomerPhotos();
    }
  };

  const togglePublish = async (photo: AdminCustomerPhoto) => {
    try {
      setBusyId(photo.id);
      const nextPublished = !photo.is_published;
      const res = await fetch(`/api/admin/customer-photos/${photo.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ is_published: nextPublished }),
      });

      const data = (await res.json()) as {
        photo?: AdminCustomerPhoto;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Failed to update publish status.");
        return;
      }

      if (data.photo) {
        setPhotos((prev) =>
          prev.map((p) => (p.id === photo.id ? data.photo! : p)),
        );
        setSummary((prev) => ({
          ...prev,
          publishedCount: nextPublished
            ? prev.publishedCount + 1
            : Math.max(0, prev.publishedCount - 1),
          hiddenCount: nextPublished
            ? Math.max(0, prev.hiddenCount - 1)
            : prev.hiddenCount + 1,
        }));
      }
      setNotice(
        nextPublished
          ? "Photo is now live in Customer Photos."
          : "Photo hidden from the public website.",
      );
    } catch {
      setError("Network error while updating photo.");
    } finally {
      setBusyId(null);
    }
  };

  const saveEditCaption = async (photoId: string) => {
    try {
      setBusyId(photoId);
      const res = await fetch(`/api/admin/customer-photos/${photoId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ caption: editCaption.trim() || null }),
      });
      const data = (await res.json()) as {
        photo?: AdminCustomerPhoto;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Failed to save caption.");
        return;
      }
      if (data.photo) {
        setPhotos((prev) =>
          prev.map((p) => (p.id === photoId ? data.photo! : p)),
        );
      }
      setEditingId(null);
      setNotice("Caption updated.");
    } catch {
      setError("Network error while saving caption.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusyId(deleteTarget.id);
      const res = await fetch(`/api/admin/customer-photos/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to delete photo.");
        return;
      }
      setPhotos((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setSummary((prev) => ({
        totalPhotos: Math.max(0, prev.totalPhotos - 1),
        publishedCount: deleteTarget.is_published
          ? Math.max(0, prev.publishedCount - 1)
          : prev.publishedCount,
        hiddenCount: !deleteTarget.is_published
          ? Math.max(0, prev.hiddenCount - 1)
          : prev.hiddenCount,
      }));
      setDeleteTarget(null);
      setNotice("Customer photo deleted.");
    } catch {
      setError("Network error while deleting photo.");
    } finally {
      setBusyId(null);
    }
  };

  if (needsMigration) {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-50 p-6 sm:p-8 text-brown">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-serif text-2xl font-normal">
              Customer Photos Database Setup Required
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-soft leading-relaxed">
              The <code className="rounded bg-amber-100 px-1.5 py-0.5">customer_photos</code> table is not in Supabase yet. Run the migration file{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5">
                supabase/migrations/20261206000000_create_customer_photos_system.sql
              </code>{" "}
              in your Supabase SQL Editor, then click Refresh.
            </p>
            <button
              type="button"
              onClick={() => void fetchCustomerPhotos()}
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brown px-5 py-2.5 text-sm font-medium text-cream cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-brown font-normal">
            Customer Photos Management
          </h2>
          <p className="mt-1 text-sm text-taupe">
            Upload real nail photos from your phone. New uploads stay hidden until you press Publish.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchCustomerPhotos()}
          disabled={loading}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-beige bg-cream px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-brown hover:border-champagne cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-5">
        <div className="rounded-xl border border-beige bg-cream p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-wider text-taupe uppercase">
            Total Photos
          </p>
          <p className="mt-1 font-serif text-2xl sm:text-3xl text-brown">
            {summary.totalPhotos}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-700/25 bg-emerald-50/60 p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-wider text-emerald-900 uppercase">
            Published
          </p>
          <p className="mt-1 font-serif text-2xl sm:text-3xl text-emerald-900">
            {summary.publishedCount}
          </p>
        </div>
        <div className="rounded-xl border border-beige-dark bg-sand/50 p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-wider text-taupe uppercase">
            Hidden
          </p>
          <p className="mt-1 font-serif text-2xl sm:text-3xl text-brown">
            {summary.hiddenCount}
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-700/30 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose bg-blush-soft px-4 py-3 text-sm text-brown"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Upload Area (Phone & Desktop Friendly) */}
      <div className="rounded-2xl border border-beige bg-cream p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl text-brown font-normal">
              Add Customer Photos
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              Select one or multiple photos from your phone. Location EXIF data is automatically removed.
            </p>
          </div>

          <label className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brown px-6 py-3 text-sm font-medium text-cream shadow-xs hover:bg-brown/90 transition-colors cursor-pointer shrink-0">
            <Camera className="h-4 w-4" />
            <span>
              {optimizingFiles ? "Preparing Photos..." : "Select Photos"}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => void handleFileSelect(e.target.files)}
            />
          </label>
        </div>

        {/* Preview Queue Before Upload */}
        {uploadQueue.length > 0 && (
          <div className="mt-6 space-y-4 border-t border-beige pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-semibold text-brown">
                Preview ({uploadQueue.length} photo
                {uploadQueue.length > 1 ? "s" : ""} ready)
              </p>

              <button
                type="button"
                onClick={() => void uploadAllAsPreview()}
                disabled={uploadingQueue}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-champagne px-6 py-3 text-sm font-semibold text-cream shadow-xs hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {uploadingQueue ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Upload as Hidden Preview</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {uploadQueue.map((item) => (
                <div
                  key={item.localId}
                  className="rounded-xl border border-beige bg-ivory p-3 flex flex-col gap-3"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-sand/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.optimized.previewUrl}
                      alt="Upload preview"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => removeQueueItem(item.localId)}
                      disabled={uploadingQueue}
                      className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-cream/90 text-brown shadow-xs cursor-pointer"
                      aria-label="Remove from preview"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={160}
                    placeholder="Optional short caption (e.g. Soft pink French)"
                    value={item.caption}
                    onChange={(e) =>
                      updateQueueCaption(item.localId, e.target.value)
                    }
                    className="w-full rounded-lg border border-beige bg-cream px-3 py-2.5 text-sm text-brown placeholder:text-taupe-light focus:border-champagne focus:outline-hidden"
                  />

                  {item.error && (
                    <p className="text-xs text-rose font-medium">{item.error}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Existing Customer Photos Management Grid */}
      {loading ? (
        <div className="py-12 text-center text-taupe">
          Loading customer photos...
        </div>
      ) : photos.length === 0 ? (
        <div className="rounded-2xl border border-beige bg-cream p-10 text-center text-ink-soft">
          No customer photos uploaded yet. Tap &ldquo;Select Photos&rdquo; above to add real nail photos from your phone or computer.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => {
            const isBusy = busyId === photo.id;
            const isEditing = editingId === photo.id;

            return (
              <div
                key={photo.id}
                className="flex flex-col rounded-2xl border border-beige bg-cream overflow-hidden shadow-2xs"
              >
                <div className="relative aspect-[4/5] w-full bg-sand/30">
                  <Image
                    src={photo.image_url}
                    alt={photo.alt_text || "Customer nail photo"}
                    fill
                    sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 94vw"
                    className="object-contain"
                  />
                  <span
                    className={`absolute top-3 left-3 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                      photo.is_published
                        ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                        : "border-beige-dark bg-cream/95 text-taupe"
                    }`}
                  >
                    {photo.is_published ? "Published" : "Hidden"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 gap-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        maxLength={160}
                        placeholder="Optional short caption"
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        className="w-full rounded-lg border border-beige bg-ivory px-3 py-2 text-sm text-brown focus:border-champagne focus:outline-hidden"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveEditCaption(photo.id)}
                          disabled={isBusy}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-brown px-3 py-2 text-xs font-semibold text-cream cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-beige px-3 py-2 text-xs font-semibold text-brown cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-brown">
                        {photo.caption || (
                          <span className="italic text-taupe">No caption</span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(photo.id);
                          setEditCaption(photo.caption || "");
                        }}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-taupe hover:text-brown cursor-pointer shrink-0"
                        aria-label="Edit caption"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Action Buttons (>= 48px touch targets for mobile management) */}
                  <div className="flex items-center gap-2 border-t border-beige pt-3">
                    <button
                      type="button"
                      onClick={() => void togglePublish(photo)}
                      disabled={isBusy}
                      className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                        photo.is_published
                          ? "border border-beige-dark bg-sand/60 text-brown hover:bg-sand"
                          : "bg-emerald-700 text-white hover:bg-emerald-800"
                      }`}
                    >
                      {photo.is_published ? (
                        <>
                          <EyeOff className="h-4 w-4" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-4 w-4" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(photo)}
                      disabled={isBusy}
                      className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-rose/40 bg-blush-soft text-brown hover:bg-rose/20 transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown/60 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-beige bg-cream p-6 shadow-xl">
            <h3 className="font-serif text-xl text-brown font-normal">
              Delete Customer Photo?
            </h3>
            <p className="mt-2 text-sm text-ink-soft">
              This will permanently remove this photo from the website and storage.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[48px] flex-1 rounded-xl border border-beige bg-ivory px-4 py-2.5 text-sm font-semibold text-brown cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={busyId === deleteTarget.id}
                className="min-h-[48px] flex-1 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {busyId === deleteTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
