type PropertiStatus = { error: string; cobaLagi: () => void; memuat: string };

export default function StatusData({ error, cobaLagi, memuat }: PropertiStatus) {
  return error ? (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
      <p role="alert">{error}</p>
      <button type="button" onClick={cobaLagi} className="mt-2 min-h-11 cursor-pointer rounded-lg px-2 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
        Coba lagi
      </button>
    </div>
  ) : <p role="status" className="rounded-2xl border border-stone-200 bg-white p-4 text-sm text-slate-700">{memuat}</p>;
}
