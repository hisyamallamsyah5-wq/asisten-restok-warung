-- Skema Postgres semua tabel.
-- 17 tabel, daftar dan aturannya di docs/kontrak.md bagian 5.
-- RLS menyala di semua tabel tanpa policy. Pemilik: Isam + Syahla (Tugas I2, S1).
--
-- Jalankan sekali di database kosong. Setelah dijalankan jangan diedit:
-- perubahan berikutnya ditulis di file baru (002_...sql).

BEGIN;

-- ========== Bersama ==========

CREATE TABLE wilayah (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE
);

CREATE TABLE katalog_barang (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama     text NOT NULL UNIQUE,
  kategori text NOT NULL,
  satuan   text NOT NULL,
  aktif    boolean NOT NULL DEFAULT true
);

-- ========== Pemilik data ==========

CREATE TABLE warung (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama        text NOT NULL,
  wilayah_id  uuid NOT NULL REFERENCES wilayah (id),
  alamat      text NOT NULL,
  aktif       boolean NOT NULL DEFAULT true,
  demo        boolean NOT NULL DEFAULT false,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE penyalur (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama         text NOT NULL,
  telepon      text NOT NULL,
  email        text NOT NULL,
  nib          text NOT NULL,
  alamat       text NOT NULL,
  status       text NOT NULL DEFAULT 'menunggu'
               CHECK (status IN ('menunggu', 'terverifikasi', 'ditolak')),
  alasan_tolak text,
  aktif        boolean NOT NULL DEFAULT true,
  demo         boolean NOT NULL DEFAULT false,
  dibuat_pada  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pengguna (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  hash_password text NOT NULL,
  peran         text NOT NULL,
  warung_id     uuid REFERENCES warung (id),
  penyalur_id   uuid REFERENCES penyalur (id),
  -- Satu akun satu peran, dan pemilik datanya harus cocok dengan perannya.
  CONSTRAINT pengguna_peran_cocok CHECK (
    (peran IN ('pemilik', 'kasir') AND warung_id IS NOT NULL AND penyalur_id IS NULL)
    OR (peran = 'penyalur' AND penyalur_id IS NOT NULL AND warung_id IS NULL)
    OR (peran = 'pengelola' AND warung_id IS NULL AND penyalur_id IS NULL)
  )
);
CREATE INDEX pengguna_warung_idx ON pengguna (warung_id);
CREATE INDEX pengguna_penyalur_idx ON pengguna (penyalur_id);

-- ========== Milik Agen (penyalur) ==========
-- Primary key yang diawali penyalur_id sekaligus menjadi index-nya.

CREATE TABLE wilayah_penyalur (
  penyalur_id uuid NOT NULL REFERENCES penyalur (id),
  wilayah_id  uuid NOT NULL REFERENCES wilayah (id),
  ongkir      integer NOT NULL CHECK (ongkir >= 0),
  PRIMARY KEY (penyalur_id, wilayah_id)
);
CREATE INDEX wilayah_penyalur_wilayah_idx ON wilayah_penyalur (wilayah_id);

CREATE TABLE harga_penyalur (
  penyalur_id     uuid NOT NULL REFERENCES penyalur (id),
  katalog_id      uuid NOT NULL REFERENCES katalog_barang (id),
  harga           integer NOT NULL CHECK (harga > 0),
  minimal_order   integer NOT NULL DEFAULT 1 CHECK (minimal_order > 0),
  diperbarui_pada timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (penyalur_id, katalog_id)
);
CREATE INDEX harga_penyalur_katalog_idx ON harga_penyalur (katalog_id);

CREATE TABLE unggahan_harga (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  penyalur_id uuid NOT NULL REFERENCES penyalur (id),
  nama_berkas text NOT NULL,
  status      text NOT NULL DEFAULT 'pratinjau' CHECK (status IN ('pratinjau', 'disimpan')),
  isi_mentah  jsonb NOT NULL,
  pemetaan    jsonb,
  baris       jsonb NOT NULL DEFAULT '[]',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX unggahan_harga_penyalur_idx ON unggahan_harga (penyalur_id, dibuat_pada);

-- ========== Milik warung: barang dan penjualan ==========

CREATE TABLE produk (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warung_id           uuid NOT NULL REFERENCES warung (id),
  katalog_id          uuid NOT NULL REFERENCES katalog_barang (id),
  harga_jual          integer NOT NULL CHECK (harga_jual >= 0),
  harga_beli_terakhir integer NOT NULL CHECK (harga_beli_terakhir >= 0),
  stok                integer NOT NULL DEFAULT 0 CHECK (stok >= 0),
  stok_minimum        integer NOT NULL DEFAULT 0 CHECK (stok_minimum >= 0),
  aktif               boolean NOT NULL DEFAULT true,
  UNIQUE (warung_id, katalog_id)   -- sekaligus index warung_id
);

CREATE TABLE transaksi (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warung_id     uuid NOT NULL REFERENCES warung (id),
  nomor_struk   text NOT NULL UNIQUE,
  metode        text NOT NULL CHECK (metode IN ('tunai', 'non_tunai')),
  total         integer NOT NULL CHECK (total >= 0),
  uang_diterima integer NOT NULL CHECK (uang_diterima >= 0),
  kembalian     integer NOT NULL CHECK (kembalian >= 0),
  dibuat_pada   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transaksi_warung_idx ON transaksi (warung_id, dibuat_pada);

CREATE TABLE item_transaksi (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id        uuid NOT NULL REFERENCES transaksi (id) ON DELETE CASCADE,
  produk_id           uuid NOT NULL REFERENCES produk (id),
  nama_saat_itu       text NOT NULL,
  jumlah              integer NOT NULL CHECK (jumlah > 0),
  harga_jual_saat_itu integer NOT NULL CHECK (harga_jual_saat_itu >= 0),
  harga_beli_saat_itu integer NOT NULL CHECK (harga_beli_saat_itu >= 0)
);
CREATE INDEX item_transaksi_transaksi_idx ON item_transaksi (transaksi_id);
CREATE INDEX item_transaksi_produk_idx ON item_transaksi (produk_id);

CREATE TABLE penomoran_struk (
  warung_id uuid NOT NULL REFERENCES warung (id),
  tanggal   date NOT NULL,          -- tanggal WIB
  terakhir  integer NOT NULL CHECK (terakhir > 0),
  PRIMARY KEY (warung_id, tanggal)
);

-- ========== Milik warung: Asisten (di kode: agen) ==========

CREATE TABLE run_agen (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),   -- biasanya dikirim browser
  warung_id   uuid NOT NULL REFERENCES warung (id),
  perintah    text NOT NULL,
  status      text NOT NULL DEFAULT 'berjalan'
              CHECK (status IN ('berjalan', 'menunggu_persetujuan', 'selesai', 'gagal')),
  riwayat     jsonb NOT NULL DEFAULT '[]',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX run_agen_warung_idx ON run_agen (warung_id, dibuat_pada);

CREATE TABLE langkah_agen (
  run_id      uuid NOT NULL REFERENCES run_agen (id) ON DELETE CASCADE,
  urutan      integer NOT NULL,
  jenis       text NOT NULL
              CHECK (jenis IN ('rencana', 'tool', 'jawaban', 'persetujuan', 'error')),
  tool        text,
  input       jsonb,
  output      jsonb,
  teks        text,
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, urutan)
);

CREATE TABLE aksi_tertunda (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warung_id       uuid NOT NULL REFERENCES warung (id),
  run_id          uuid NOT NULL REFERENCES run_agen (id),
  tool            text NOT NULL CHECK (tool IN ('kirim_pesanan', 'ubah_harga_jual')),
  argumen         jsonb NOT NULL,
  status          text NOT NULL DEFAULT 'menunggu'
                  CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
  alasan_tolak    text,
  diputuskan_pada timestamptz
);
CREATE INDEX aksi_tertunda_warung_idx ON aksi_tertunda (warung_id, status);
CREATE INDEX aksi_tertunda_run_idx ON aksi_tertunda (run_id);

CREATE TABLE pesanan_penyalur (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warung_id   uuid NOT NULL REFERENCES warung (id),
  run_id      uuid NOT NULL REFERENCES run_agen (id),
  penyalur_id uuid NOT NULL REFERENCES penyalur (id),
  items       jsonb NOT NULL,
  subtotal    integer NOT NULL CHECK (subtotal >= 0),
  ongkir      integer NOT NULL CHECK (ongkir >= 0),
  total       integer NOT NULL CHECK (total = subtotal + ongkir),
  status      text NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft', 'dikirim', 'diterima', 'ditolak')),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pesanan_penyalur_warung_idx ON pesanan_penyalur (warung_id, dibuat_pada);
CREATE INDEX pesanan_penyalur_penyalur_idx ON pesanan_penyalur (penyalur_id);
CREATE INDEX pesanan_penyalur_run_idx ON pesanan_penyalur (run_id);

CREATE TABLE laporan (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warung_id       uuid NOT NULL REFERENCES warung (id),
  run_id          uuid NOT NULL REFERENCES run_agen (id),
  periode_mulai   date NOT NULL,
  periode_selesai date NOT NULL,
  isi             text NOT NULL,
  dibuat_pada     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX laporan_warung_idx ON laporan (warung_id, dibuat_pada);
CREATE INDEX laporan_run_idx ON laporan (run_id);

-- ========== Row Level Security ==========
-- Tanpa policy: tertutup lewat API publik Supabase. Backend tetap bisa membaca
-- karena masuk sebagai pemilik tabel (postgres).

ALTER TABLE wilayah          ENABLE ROW LEVEL SECURITY;
ALTER TABLE katalog_barang   ENABLE ROW LEVEL SECURITY;
ALTER TABLE warung           ENABLE ROW LEVEL SECURITY;
ALTER TABLE penyalur         ENABLE ROW LEVEL SECURITY;
ALTER TABLE pengguna         ENABLE ROW LEVEL SECURITY;
ALTER TABLE wilayah_penyalur ENABLE ROW LEVEL SECURITY;
ALTER TABLE harga_penyalur   ENABLE ROW LEVEL SECURITY;
ALTER TABLE unggahan_harga   ENABLE ROW LEVEL SECURITY;
ALTER TABLE produk           ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi        ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_transaksi   ENABLE ROW LEVEL SECURITY;
ALTER TABLE penomoran_struk  ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_agen         ENABLE ROW LEVEL SECURITY;
ALTER TABLE langkah_agen     ENABLE ROW LEVEL SECURITY;
ALTER TABLE aksi_tertunda    ENABLE ROW LEVEL SECURITY;
ALTER TABLE pesanan_penyalur ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan          ENABLE ROW LEVEL SECURITY;

COMMIT;
