package com.girsang.stiker.model.dto.response

import com.girsang.stiker.config.JenisRiwayatStok

data class RiwayatStokResponse (
    val id: String,

    val dataBarangId: String?,
    val namaBarang: String,

    val tanggal: Long,

    val jenis: String,

    val referensiId: String,
    val perubahan: Long,
    val saldoAwal: Long,
    val saldoAkhir: Long,

    val dataPenggunaId: String,
    val namaPengguna: String,

    val keterangan: String? = null
)

data class TabelRiwayatResponse(
    val id: String,
    val tanggal: Long?,
    val namaBarang: String?,
    val jenis: String,
    val saldoAwal: Long?,
    val perubahan: Long?,
    val saldoAkhir: Long?
)

data class TabelRiwayatPageResponse (
    val content: List<TabelRiwayatResponse>,
    val page: PageInfo
)