import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { TrackStatus } from "@/lib/supabase/types";

export interface CatalogTrack {
  id: string;
  slug: string;
  divisi: string;
  status: TrackStatus;
  industrySlug: string;
  industryName: string;
  companyName: string;
  companyProfile: string;
  isFictional: boolean;
  levelCount: number;
  taskCount: number;
}

export interface CatalogData {
  industries: Array<{ id: string; slug: string; nama: string; urutan: number }>;
  tracks: CatalogTrack[];
}

export interface TrackDetailTask {
  id: string;
  urutan: number;
  judul: string;
  ringkasan: string;
}

export interface TrackDetailLevel {
  id: string;
  urutan: number;
  nama: string;
  isFree: boolean;
  tasks: TrackDetailTask[];
}

export interface TrackDetail {
  id: string;
  slug: string;
  divisi: string;
  personaAtasan: string;
  status: TrackStatus;
  industryName: string;
  companyName: string;
  companyProfile: string;
  isFictional: boolean;
  levels: TrackDetailLevel[];
}

export async function getCatalogData(): Promise<CatalogData> {
  const admin = createSupabaseAdminClient();

  const [{ data: industries, error: indErr }, { data: tracks, error: trkErr }] =
    await Promise.all([
      admin
        .from("industries")
        .select("id, slug, nama, urutan")
        .order("urutan", { ascending: true }),
      admin
        .from("tracks")
        .select(
          `
          id,
          slug,
          divisi,
          status,
          companies!inner (
            nama,
            profil,
            is_fictional,
            industries!inner (
              slug,
              nama
            )
          ),
          levels (
            id,
            tasks ( id )
          )
        `
        )
        .in("status", ["published", "coming_soon"])
        .order("status", { ascending: false }),
    ]);

  if (indErr) throw indErr;
  if (trkErr) throw trkErr;

  type RawTrack = {
    id: string;
    slug: string;
    divisi: string;
    status: TrackStatus;
    companies: {
      nama: string;
      profil: string;
      is_fictional: boolean;
      industries: { slug: string; nama: string };
    };
    levels: Array<{ id: string; tasks: Array<{ id: string }> }>;
  };

  const formattedTracks: CatalogTrack[] = ((tracks ?? []) as unknown as RawTrack[])
    .map((t) => {
      const levels = t.levels ?? [];
      const taskCount = levels.reduce(
        (sum, lvl) => sum + (lvl.tasks?.length ?? 0),
        0
      );
      return {
        id: t.id,
        slug: t.slug,
        divisi: t.divisi,
        status: t.status,
        industrySlug: t.companies.industries.slug,
        industryName: t.companies.industries.nama,
        companyName: t.companies.nama,
        companyProfile: t.companies.profil,
        isFictional: t.companies.is_fictional,
        levelCount: levels.length || 3,
        taskCount: taskCount || 9,
      };
    })
    .sort((a, b) => {
      if (a.status === "published" && b.status !== "published") return -1;
      if (a.status !== "published" && b.status === "published") return 1;
      return a.divisi.localeCompare(b.divisi, "id");
    });

  return {
    industries: industries ?? [],
    tracks: formattedTracks,
  };
}

export async function getTrackDetailBySlug(
  slug: string
): Promise<TrackDetail | null> {
  const admin = createSupabaseAdminClient();

  const { data: track, error } = await admin
    .from("tracks")
    .select(
      `
      id,
      slug,
      divisi,
      persona_atasan,
      status,
      companies!inner (
        nama,
        profil,
        is_fictional,
        industries!inner (
          nama
        )
      ),
      levels (
        id,
        urutan,
        nama,
        is_free,
        tasks (
          id,
          urutan,
          judul,
          modul_json
        )
      )
    `
    )
    .eq("slug", slug)
    .in("status", ["published", "coming_soon"])
    .maybeSingle();

  if (error) throw error;
  if (!track) return null;

  type RawDetail = {
    id: string;
    slug: string;
    divisi: string;
    persona_atasan: string;
    status: TrackStatus;
    companies: {
      nama: string;
      profil: string;
      is_fictional: boolean;
      industries: { nama: string };
    };
    levels: Array<{
      id: string;
      urutan: number;
      nama: string;
      is_free: boolean;
      tasks: Array<{
        id: string;
        urutan: number;
        judul: string;
        modul_json: { ringkasan?: string } | null;
      }>;
    }>;
  };

  const raw = track as unknown as RawDetail;

  const levels: TrackDetailLevel[] = [...(raw.levels ?? [])]
    .sort((a, b) => a.urutan - b.urutan)
    .map((lvl) => ({
      id: lvl.id,
      urutan: lvl.urutan,
      nama: lvl.nama,
      isFree: lvl.is_free,
      tasks: [...(lvl.tasks ?? [])]
        .sort((a, b) => a.urutan - b.urutan)
        .map((task) => ({
          id: task.id,
          urutan: task.urutan,
          judul: task.judul,
          ringkasan: task.modul_json?.ringkasan ?? "",
        })),
    }));

  return {
    id: raw.id,
    slug: raw.slug,
    divisi: raw.divisi,
    personaAtasan: raw.persona_atasan,
    status: raw.status,
    industryName: raw.companies.industries.nama,
    companyName: raw.companies.nama,
    companyProfile: raw.companies.profil,
    isFictional: raw.companies.is_fictional,
    levels,
  };
}
