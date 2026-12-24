import { api } from "../api";
import { LoadState, PageHead, useLoad, waktu } from "../components/ui";

const nilai = (v: unknown) => (v === true ? "ya" : v === false ? "tidak" : String(v ?? "-"));

export default function RiwayatPage() {
  const { data, error, reload } = useLoad(api.activity);
  return (
    <>
      <PageHead title="Riwayat perubahan" back="/lainnya" />
      {!data || error ? (
        <LoadState error={error} retry={reload} />
      ) : (
        <>
          <p className="mb-4 text-muted">100 perubahan terakhir.</p>
          <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {data.map((a) => (
              <li key={a.id} className="px-5 py-3">
                <p className="font-semibold">{a.summary}</p>
                {a.changes && Object.entries(a.changes).map(([k, [from, to]]) => (
                  <p key={k} className="text-[15px]">{k}: {nilai(from)} menjadi {nilai(to)}</p>
                ))}
                <p className="text-sm text-muted">{a.actorName}, {waktu(a.createdAt)}</p>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
