import { input } from "@/components/admin/KontrolForm";
import type { PenyalurIsi } from "@/lib/types";

export default function KolomProfil({ data }: {
  data?: PenyalurIsi;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Nama usaha<input name="nama" defaultValue={data?.nama} required className={input} /></label>
      <label>NIB<input name="nib" inputMode="numeric" defaultValue={data?.nib} required className={input} /></label>
      <label>Telepon<input name="telepon" type="tel" defaultValue={data?.telepon} required className={input} /></label>
      <label>{data ? "Email usaha" : "Email"}<input name="email" type="email" defaultValue={data?.email} required className={input} /></label>
      <label className="sm:col-span-2">Alamat<textarea name="alamat" rows={2} defaultValue={data?.alamat} required className={`${input} py-2`} /></label>
    </div>
  );
}
