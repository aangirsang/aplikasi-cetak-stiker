package com.girsang.stiker.model.dto.response

import java.math.BigDecimal

data class PembelianRinciResponse(

    val id: String,
    val dataBarangId: String?,
    val tanggal: Long,
    val namaBarang: String,
    val harga: BigDecimal = BigDecimal.ZERO,
    val jumlah: Long,
    val total: BigDecimal = BigDecimal.ZERO

)

data class TabelPembelianRinciResponse(
    val id: String,
    val dataBarangId: String,
    val namaBarang: String,
    val harga: BigDecimal = BigDecimal.ZERO,
    val jumlah: Long,
    val total: BigDecimal = BigDecimal.ZERO
)

data class NewTabelPembelianRinciResponse(
    val id: String,
    val tanggal: Long,
    val namaBarang: String,
    val harga: BigDecimal = BigDecimal.ZERO,
    val jumlah: Long,
    val total: BigDecimal = BigDecimal.ZERO
)

data class NewTabelPembelianRinciPageResponse(
    val content: List<NewTabelPembelianRinciResponse>,
    val page: PageInfo
)

data class TabelRekapPembelianRinciResponse(
    val namaBarang: String,
    val jumlah: Long
)

data class TabelRekapPembelianRinciPageResponse(
    val content: List<TabelRekapPembelianRinciResponse>,
    val page: PageInfo
)