"""hitung_kebutuhan (kode biasa, bukan LLM).

Pemilik: Naira. Lihat Kontrak bersama di dokumen rencana implementasi.
"""


def hitung_kebutuhan(terjual_28_hari: int, stok: int, stok_minimum: int, hari_target: int) -> int:
    """Jumlah yang perlu dibeli: rata-rata harian x hari target + stok minimum - stok."""
    # -(-a // b) = pembulatan ke atas memakai bilangan bulat, jadi tidak ada galat desimal.
    perkiraan_laku = -(-terjual_28_hari * hari_target // 28)
    return max(0, perkiraan_laku + stok_minimum - stok)
