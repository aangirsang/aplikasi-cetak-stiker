package com.girsang.stiker.model.dto.response

import java.math.BigDecimal

data class PembelianResponse(

    val id: String,
    val dataPenggunaId: String,
    val namaPengguna: String,
    val tanggal: Long,
    val subtotal: BigDecimal = BigDecimal.ZERO,
    val rincian: List<PembelianRinciResponse>

)

data class TabelPembelianResponse(
    val id: String,
    val tanggal: Long,
    val namaPengguna: String,
    val subtotal: BigDecimal = BigDecimal.ZERO,
)

data class TabelPembelianPageResponse(
    val content: List<TabelPembelianResponse>,
    val page: PageInfo
)