
"""Aplikasi FastAPI: daftar semua router dan handler error -> { "error": pesan }.

Pemilik: Syahla. Lihat docs/spec-backend.md.
Router lain ditambahkan di sini satu per satu sesuai tugas.
"""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.errors import ErrorDomain
from app.routers import auth, katalog, sehat
from app.routers.produk import router as router_produk
from app.routers.transaksi import router as router_transaksi
from app.routers.penyalur import router as router_penyalur
from app.routers.laporan import router as router_laporan
from app.routers.dasbor import router as router_dasbor
from app.routers.aksi import router as router_aksi
from app.routers.demo import router as router_demo

logger = logging.getLogger(__name__)

app = FastAPI(title="Asisten Restok Warung")


@app.exception_handler(ErrorDomain)
async def tangani_error_domain(
    request: Request,
    exc: ErrorDomain,
) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": str(exc)},
    )


@app.exception_handler(RequestValidationError)
async def tangani_error_validasi(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    kesalahan = exc.errors()[0]

    field = ".".join(
        str(bagian) for bagian in kesalahan["loc"]
    )

    pesan = f"Validasi: {field} tidak valid"

    return JSONResponse(
        status_code=400,
        content={"error": pesan},
    )


@app.exception_handler(HTTPException)
async def tangani_error_http(
    request: Request,
    exc: HTTPException,
) -> JSONResponse:
    if exc.status_code == 500:
        pesan = "Terjadi kesalahan di server"
    elif isinstance(exc.detail, str):
        pesan = exc.detail
    else:
        pesan = "Permintaan tidak dapat diproses"

    return JSONResponse(
        status_code=exc.status_code,
        content={"error": pesan},
        headers=exc.headers,
    )


@app.exception_handler(Exception)
async def tangani_error_server(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    logger.error(
        "Terjadi kesalahan internal server",
        exc_info=exc,
    )

    return JSONResponse(
        status_code=500,
        content={"error": "Terjadi kesalahan di server"},
    )


app.include_router(sehat.router)
app.include_router(katalog.router)
app.include_router(auth.router)
app.include_router(router_produk)
app.include_router(router_transaksi)
app.include_router(router_penyalur)
app.include_router(router_laporan)
app.include_router(router_dasbor)
app.include_router(router_aksi)
app.include_router(router_demo)