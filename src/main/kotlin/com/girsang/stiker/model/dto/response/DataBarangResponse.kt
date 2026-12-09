package com.girsang.stiker.model.dto.response

data class TabelBarangResponse(
    val id: String,
    val namaBarang: String,
    val stokBarang: Long = 0,
)

data class TabelBarangPageResponse(
    val content: List<TabelBarangResponse>,
    val page: PageInfo
)