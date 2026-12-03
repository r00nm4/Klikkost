"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Film,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";

type PhotoModeProps = {
  mode: "photos";
  value: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
  disabled?: boolean;
};

type VideoModeProps = {
  mode: "video360";
  value: string | null;
  onChange: (url: string | null) => void;
  disabled?: boolean;
};

export type MediaUploaderProps = PhotoModeProps | VideoModeProps;

const MAX_PHOTO_WIDTH = 1600;
const PHOTO_QUALITY = 0.82;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Gagal membaca gambar."));
      element.src = objectUrl;
    });

    const scale =
      img.naturalWidth > MAX_PHOTO_WIDTH
        ? MAX_PHOTO_WIDTH / img.naturalWidth
        : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            canvas.toBlob(resolve, "image/jpeg", PHOTO_QUALITY);
          }
        },
        "image/webp",
        PHOTO_QUALITY
      );
    });

    if (!blob) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${ext}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function uploadWithProgress(
  signedUrl: string,
  file: File,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("cacheControl", "3600");
    formData.append("", file);

    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl, true);
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload gagal (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Koneksi gagal saat mengunggah file ke Supabase Storage."));
    };

    xhr.send(formData);
  });
}

async function requestSignedUpload(
  kind: "photo" | "video360",
  file: File
): Promise<{ signedUrl: string; publicUrl: string }> {
  const response = await fetch("/api/storage/sign-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind,
      fileName: file.name,
      contentType: file.type,
      fileSize: file.size,
    }),
  });
  const data = (await response.json().catch(() => null)) as {
    signedUrl?: string;
    publicUrl?: string;
    message?: string;
  } | null;

  if (!response.ok || !data?.signedUrl || !data?.publicUrl) {
    throw new Error(data?.message || "Gagal meminta izin upload.");
  }

  return { signedUrl: data.signedUrl, publicUrl: data.publicUrl };
}

async function deleteStorageObject(url: string) {
  await fetch("/api/storage/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
}

export default function MediaUploader(props: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (props.mode === "video360") {
    const { value, onChange, disabled } = props;

    async function handleVideoFiles(files: FileList | null) {
      if (!files || files.length === 0 || disabled) return;
      const file = files[0];
      setError(null);

      if (!["video/mp4", "video/webm"].includes(file.type)) {
        setError("Format video harus .mp4 atau .webm.");
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setError("Ukuran video maksimal 100 MB.");
        return;
      }

      setUploading(true);
      setProgress(0);
      setStatusText(`Mengunggah ${file.name}...`);
      try {
        const { signedUrl, publicUrl } = await requestSignedUpload(
          "video360",
          file
        );
        await uploadWithProgress(signedUrl, file, setProgress);
        if (value) {
          await deleteStorageObject(value).catch(() => null);
        }
        onChange(publicUrl);
        setStatusText("Video 360° berhasil diunggah.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload video gagal.");
      } finally {
        setUploading(false);
      }
    }

    async function handleRemoveVideo() {
      if (!value || disabled) return;
      setError(null);
      try {
        await deleteStorageObject(value);
        onChange(null);
      } catch {
        setError("Gagal menghapus video dari storage.");
      }
    }

    return (
      <div className="space-y-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleVideoFiles(e.dataTransfer.files);
          }}
          className={`glass-card flex flex-col items-center justify-center rounded-2xl border-dashed p-5 text-center transition ${
            dragging
              ? "border-emerald-500 bg-emerald-50/70"
              : "border-slate-300/80"
          } ${disabled ? "opacity-60" : ""}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/webm"
            disabled={disabled || uploading}
            onChange={(e) => {
              void handleVideoFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
            {uploading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Film size={20} />
            )}
          </div>
          <p className="mt-2.5 text-sm font-bold text-slate-900">
            Unggah Video 360° Walkthrough
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Format MP4 atau WebM (maks. 100 MB) — langsung ke Supabase Storage
          </p>

          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            className="glass-pill mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-900 disabled:opacity-50"
          >
            <UploadCloud size={15} className="text-emerald-700" />
            {uploading ? `Mengunggah (${progress}%)` : "Pilih File Video"}
          </button>

          {uploading && (
            <div className="mt-3 w-full max-w-xs">
              <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] font-medium tabular-nums text-emerald-700">
                {statusText} ({progress}%)
              </p>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-300/80 bg-rose-50/90 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {error}
          </p>
        )}

        {value && (
          <div className="glass-card overflow-hidden rounded-2xl p-3">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-950">
              <video
                src={value}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-slate-600">
                Video 360° aktif
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => void handleRemoveVideo()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Hapus Video
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // PHOTO MODE
  const { value, onChange, maxFiles = 8, disabled } = props;

  async function handlePhotoFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || disabled) return;
    setError(null);

    const remaining = maxFiles - value.length;
    if (remaining <= 0) {
      setError(`Maksimal ${maxFiles} foto per kost.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    const validFiles = selected.filter((file) =>
      ["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    if (validFiles.length === 0) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }

    setUploading(true);
    setProgress(0);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < validFiles.length; i++) {
        const rawFile = validFiles[i];
        setStatusText(
          `Mengompresi & mengunggah foto ${i + 1}/${validFiles.length}...`
        );
        const compressed = await compressImage(rawFile);
        const { signedUrl, publicUrl } = await requestSignedUpload(
          "photo",
          compressed
        );
        await uploadWithProgress(signedUrl, compressed, (pct) => {
          const overall = Math.round(((i + pct / 100) / validFiles.length) * 100);
          setProgress(overall);
        });
        uploadedUrls.push(publicUrl);
      }

      onChange([...value, ...uploadedUrls]);
      setStatusText(`${uploadedUrls.length} foto berhasil diunggah.`);
    } catch (err) {
      if (uploadedUrls.length > 0) {
        onChange([...value, ...uploadedUrls]);
      }
      setError(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void handlePhotoFiles(e.dataTransfer.files);
  }

  function handleFileInput(e: ChangeEvent<HTMLInputElement>) {
    void handlePhotoFiles(e.target.files);
    e.target.value = "";
  }

  function setAsCover(index: number) {
    if (index <= 0 || index >= value.length) return;
    const next = [...value];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    onChange(next);
  }

  async function removePhoto(index: number) {
    const url = value[index];
    if (!url || disabled) return;
    setError(null);
    const next = value.filter((_, i) => i !== index);
    onChange(next);
    try {
      await deleteStorageObject(url);
    } catch {
      setError("Foto dihapus dari daftar, namun gagal dihapus dari storage.");
    }
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`glass-card flex flex-col items-center justify-center rounded-2xl border-dashed p-5 text-center transition ${
          dragging
            ? "border-emerald-500 bg-emerald-50/70"
            : "border-slate-300/80"
        } ${disabled ? "opacity-60" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || uploading || value.length >= maxFiles}
          onChange={handleFileInput}
          className="hidden"
        />

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
          {uploading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <ImagePlus size={20} />
          )}
        </div>
        <p className="mt-2.5 text-sm font-bold text-slate-900">
          Seret &amp; lepas foto kost atau pilih file
        </p>
        <p className="mt-1 text-xs text-slate-600">
          JPG, PNG, atau WebP (maks. {maxFiles} foto) · Otomatis dikompresi maks. 1600px
        </p>

        <button
          type="button"
          disabled={disabled || uploading || value.length >= maxFiles}
          onClick={() => inputRef.current?.click()}
          className="glass-pill mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-900 disabled:opacity-50"
        >
          <UploadCloud size={15} className="text-emerald-700" />
          {uploading
            ? `Mengunggah (${progress}%)`
            : value.length >= maxFiles
            ? `Batas ${maxFiles} foto tercapai`
            : `Pilih Foto (${value.length}/${maxFiles})`}
        </button>

        {uploading && (
          <div className="mt-3 w-full max-w-xs">
            <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] font-medium tabular-nums text-emerald-700">
              {statusText}
            </p>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-300/80 bg-rose-50/90 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </p>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={`glass-card group relative overflow-hidden rounded-2xl p-1.5 ${
                index === 0 ? "ring-2 ring-emerald-500/70" : ""
              }`}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-200/60">
                <Image
                  src={url}
                  alt={`Foto kost ${index + 1}`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover"
                />
                {index === 0 && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    <Star size={10} className="fill-white" />
                    Cover
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={disabled || index === 0}
                    onClick={() => movePhoto(index, -1)}
                    aria-label="Geser foto ke kiri"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-700 hover:bg-white disabled:opacity-35"
                  >
                    <ArrowLeft size={12} />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || index === value.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    aria-label="Geser foto ke kanan"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-700 hover:bg-white disabled:opacity-35"
                  >
                    <ArrowRight size={12} />
                  </button>
                  {index !== 0 && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setAsCover(index)}
                      title="Jadikan foto utama"
                      className="rounded-lg border border-emerald-500/30 bg-emerald-50/90 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      Cover
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void removePhoto(index)}
                  aria-label="Hapus foto"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200/80 bg-rose-50/80 text-rose-600 hover:bg-rose-100 disabled:opacity-35"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
