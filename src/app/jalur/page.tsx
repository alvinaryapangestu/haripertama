import { connection } from "next/server";
import { CatalogGrid } from "@/components/jalur/catalog-grid";
import { getCatalogData } from "@/features/tracks/queries";

export default async function JalurPage() {
  await connection();
  const { industries, tracks } = await getCatalogData();

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
          Katalog Jalur
        </h1>
        <p className="text-sm text-ink/70 mt-1">
          Pilih bidang pekerjaan yang ingin kamu simulasikan mulai dari hari
          pertama.
        </p>
      </div>

      <CatalogGrid industries={industries} tracks={tracks} />
    </section>
  );
}
