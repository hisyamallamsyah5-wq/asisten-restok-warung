"""Aplikasi FastAPI: daftar semua router dan handler error -> { "error": pesan }.

Pemilik: Syahla. Lihat docs/spec-backend.md.
Router lain ditambahkan di sini satu per satu sesuai tugas.
"""
from fastapi import FastAPI

from app.routers import sehat

app = FastAPI(title="Asisten Restok Warung")

app.include_router(sehat.router)
