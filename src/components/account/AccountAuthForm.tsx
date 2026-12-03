"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";

export interface AccountAuthFormProps {
  mode?: "login" | "register";
}

export default function AccountAuthForm({
  mode = "login",
}: AccountAuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [phoneWhatsApp, setPhoneWhatsApp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (
      !email.trim() ||
      !password.trim() ||
      (isRegister && (!fullName.trim() || !phoneWhatsApp.trim()))
    ) {
      setErrorMessage(
        isRegister
          ? "Mohon lengkapi nama lengkap, nomor WhatsApp, email, dan kata sandi."
          : "Lengkapi email dan kata sandi terlebih dahulu."
      );
      return;
    }

    if (isRegister && password.length < 8) {
      setErrorMessage("Kata sandi minimal 8 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            fullName: fullName.trim(),
            phoneWhatsApp: phoneWhatsApp.trim(),
            email: email.trim(),
            password,
          }
        : { email: email.trim(), password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        message?: string;
        redirectTo?: string;
        user?: { role?: string };
      } | null;

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            (isRegister
              ? "Pendaftaran akun Pemilik Kost gagal."
              : "Email atau kata sandi salah.")
        );
        return;
      }

      const target =
        data?.redirectTo ||
        (data?.user?.role === "ADMIN" ? "/admin" : "/akun");
      router.push(target);
      router.refresh();
    } catch {
      setErrorMessage("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft size={14} />
            Beranda
          </Link>
          <Link
            href="/peta"
            className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-emerald-700"
          >
            <MapPin size={13} />
            Peta UNNES
          </Link>
        </div>

        <section className="glass-elevated rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" centered href="/" />
            <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-slate-900">
              {isRegister ? "Daftar Mitra Pemilik Kost" : "Masuk Akun KlikKost"}
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">
              {isRegister
                ? "Daftarkan akun Pemilik Kost untuk mengelola listing & verifikasi KlikKost."
                : "Masuk sebagai Pemilik Kost atau Admin KlikKost dengan akun terdaftar."}
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-300/80 bg-rose-50/90 px-3.5 py-3 text-xs font-medium leading-5 text-rose-800 backdrop-blur-md"
            >
              <AlertTriangle
                size={16}
                className="mt-0.5 shrink-0 text-rose-600"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <>
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold text-slate-900"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Nama pemilik atau pengelola kost"
                    className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-whatsapp"
                    className="mb-1.5 block text-xs font-semibold text-slate-900"
                  >
                    Nomor WhatsApp aktif
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="auth-whatsapp"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phoneWhatsApp}
                      onChange={(event) => setPhoneWhatsApp(event.target.value)}
                      placeholder="6281234567890 atau 0812..."
                      className="glass-input h-11 w-full rounded-xl pl-10 pr-3.5 text-sm tabular-nums text-slate-900 outline-none placeholder:text-slate-400"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Dipakai calon penghuni untuk menghubungi Anda dan verifikasi Admin.
                  </p>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-slate-900"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@email.com"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-slate-900"
              >
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  required
                  minLength={isRegister ? 8 : undefined}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="glass-input h-11 w-full rounded-xl pl-3.5 pr-11 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-emerald-500/30"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {isRegister && (
                <p className="mt-1.5 text-[11px] text-slate-600">
                  Gunakan minimal 8 karakter. Akun baru akan ditinjau Admin sebelum publikasi.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white focus-visible:ring-2 focus-visible:ring-emerald-500/40 active:scale-[0.97] active:text-white disabled:transform-none disabled:cursor-not-allowed disabled:bg-slate-200/80 disabled:text-slate-400 disabled:shadow-none"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              <span>
                {isSubmitting
                  ? isRegister
                    ? "Mendaftarkan..."
                    : "Memverifikasi..."
                  : isRegister
                  ? "Daftar Pemilik Kost"
                  : "Masuk"}
              </span>
            </button>
          </form>

          <div className="mt-6 space-y-2.5 border-t border-slate-200/70 pt-5 text-center text-xs text-slate-600">
            {isRegister ? (
              <p>
                Sudah punya akun?{" "}
                <Link
                  href="/akun/masuk"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Masuk sekarang
                </Link>
              </p>
            ) : (
              <p>
                Belum punya akun Pemilik Kost?{" "}
                <Link
                  href="/akun/daftar"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Daftar Mitra Pemilik Kost
                </Link>
              </p>
            )}
            <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={13} className="text-emerald-700" />
              Admin &amp; Pemilik Kost masuk melalui halaman ini
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
