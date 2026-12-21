import { ArrowRight, CheckCircle2, Tag } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <section className="pt-2 pb-12 sm:py-8">
      <div className="grid md:grid-cols-12 gap-10 md:gap-8 items-center">
        {/* Left Copy */}
        <div className="md:col-span-7 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-ink/10 shadow-sm text-xs font-bold text-ink mb-5">
            <span className="w-2 h-2 rounded-full bg-lanyard animate-pulse" />
            Simulasi kerja pertama bareng Atasan AI
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight leading-[1.12] mb-5">
            Rasakan kerja dari hari pertama bersama{" "}
            <span className="text-brand relative inline-block">
              atasan AI.
              <span className="absolute bottom-1 left-0 w-full h-2.5 bg-lanyard/60 -z-10 rounded-sm" />
            </span>
          </h1>
          <p className="text-base sm:text-lg text-ink/75 leading-relaxed mb-8 max-w-xl mx-auto md:mx-0">
            Cocok untuk mahasiswa tingkat akhir, fresh graduate, dan kamu yang
            mau pindah bidang. Pilih divisi, kerjakan tugas nyata, dan dapatkan
            feedback langsung dari atasan.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
            <Link
              href="/jalur"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-lg shadow-brand/25 flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
            >
              <span>Pilih jalur</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/harga"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white hover:bg-ink/5 text-ink font-bold text-sm border border-ink/15 flex items-center justify-center gap-2 transition-all"
            >
              <Tag className="w-4 h-4 text-brand" />
              <span>Lihat harga</span>
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs font-semibold text-ink/60">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Level Pemula
              Gratis
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Tanpa kartu
              kredit
            </span>
          </div>
        </div>

        {/* Right ID Badge Mockup with Yellow Lanyard */}
        <div className="md:col-span-5 flex flex-col items-center justify-center -mt-2 md:mt-0">
          <div className="animate-sway flex flex-col items-center">
            <div className="flex flex-col items-center">
              <div className="w-8 h-16 bg-lanyard border-x-2 border-lanyard-dark/40 shadow-inner flex items-center justify-center">
                <span className="text-[7px] font-black text-ink/60 -rotate-90 tracking-widest uppercase whitespace-nowrap">
                  KOPI PAGI
                </span>
              </div>
              <div className="w-10 h-5 bg-slate-300 border border-slate-400 rounded-md -mt-1 z-10 shadow-sm flex items-center justify-center">
                <div className="w-4 h-1.5 bg-slate-500 rounded-full" />
              </div>
            </div>

            <div className="w-64 bg-white rounded-3xl shadow-badge border border-lanyard/35 overflow-hidden -mt-1.5 relative">
              <div className="bg-brand h-24 p-4 flex flex-col justify-between relative">
                <div className="w-12 h-2.5 bg-canvas rounded-full mx-auto clip-slot -mt-1" />
                <div className="flex items-center justify-between text-white">
                  <span className="font-extrabold text-sm tracking-tight">
                    HARI PERTAMA
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-lanyard text-ink text-[11px] font-extrabold">
                    AKTIF
                  </span>
                </div>
              </div>
              <div className="px-5 pb-5 pt-0 -mt-7 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-lanyard border-4 border-white shadow-md flex items-center justify-center text-ink font-extrabold text-2xl mx-auto">
                  HP
                </div>
                <div className="text-center mt-2.5">
                  <h2 className="font-extrabold text-ink text-lg leading-tight">
                    Karyawan Baru
                  </h2>
                  <p className="text-xs font-bold text-brand mt-0.5">
                    Kasir · PT Kopi Pagi
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-dashed border-ink/15 space-y-2 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-ink/50 font-medium">
                      Atasan Langsung
                    </span>
                    <span className="font-bold text-ink">Pak Budi (AI)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink/50 font-medium">Shift Aktif</span>
                    <span className="font-bold text-ink">
                      07.00 – 15.00 WIB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink/50 font-medium">Level</span>
                    <span className="font-bold text-emerald-600">
                      Pemula (Gratis)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Langkah Cara Kerja */}
      <div className="mt-16 sm:mt-20">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
            Cara kerja dalam 3 langkah
          </h2>
          <p className="text-sm text-ink/65 mt-1">
            Tanpa teori bertele-tele, langsung praktik sesuai skenario kantor.
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-3xl p-6 shadow-card border border-lanyard/35">
            <div className="w-10 h-10 rounded-xl bg-lanyard/30 text-ink font-extrabold flex items-center justify-center mb-4">
              1
            </div>
            <h3 className="font-bold text-ink text-base mb-1.5">Pilih Jalur</h3>
            <p className="text-sm text-ink/70 leading-relaxed">
              Pilih industri dan divisi yang ingin kamu coba. Mulai dari F&amp;B
              Kasir di PT Kopi Pagi.
            </p>
          </div>
          <div className="bg-white rounded-3xl p-6 shadow-card border border-lanyard/35">
            <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand font-extrabold flex items-center justify-center mb-4">
              2
            </div>
            <h3 className="font-bold text-ink text-base mb-1.5">
              Kerjakan Tugas &amp; Chat Atasan
            </h3>
            <p className="text-sm text-ink/70 leading-relaxed">
              Baca brief kerja, tanya petunjuk ke Pak Budi (atasan AI), lalu
              kirim jawabanmu untuk dinilai rubrik.
            </p>
          </div>
          <div className="bg-white rounded-3xl p-6 shadow-card border border-lanyard/35">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-extrabold flex items-center justify-center mb-4">
              3
            </div>
            <h3 className="font-bold text-ink text-base mb-1.5">
              Dapat Rapor &amp; Sertifikat
            </h3>
            <p className="text-sm text-ink/70 leading-relaxed">
              Terima skor, kekuatan, dan area perbaikan. Selesaikan semua level
              untuk sertifikat simulasi.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
