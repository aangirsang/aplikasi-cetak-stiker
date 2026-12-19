package com.girsang.stiker.model.dto.response

data class DataOrderanRinciResponse(
    val id: String,
    val dataOrderanId: String,
    val namaPengguna: String,
    val namaUmkm: String,
    val faktur: String,
    val tanggal: Long,

    //DATA STIKER
    val stikerId: String,
    val kodeStiker: String,
    val namaStiker: String,
    val ukuranStiker: String,
    var panjang: Double = 0.0,
    var lebar: Double = 0.0,
    var status: Boolean = true,
    var catatan: String? = "",
    val pathGambar1: String,
    val pathGambar2: String,
    val jumlah: Int,
    var pathTIF: String = ""
)

data class DataTabelOrderanRinciResponse(
    val id: String,
    val stikerId: String,
    val kodeStiker: String,
    val namaAnycut: String?,
    val namaStiker: String,
    val ukuranStiker: String,
    val jumlah: Int,
)

data class TabelOrderRinciResponse(
    val id: String,
    val tanggal: Long,
    val faktur: String,
    val namaUsaha: String,
    val namaAnycut: String?,
    val namaStiker: String,
    val panjang: Double = 0.0,
    val lebar: Double = 0.0,
    val jumlah: Int,
)

data class PageOrderRinciResponse(
    val content: List<TabelOrderRinciResponse>,
    val page: PageInfo,
    val totalCetak: Long
)

data class TabelRekapUmkmOrderResponse(
    val id: String,
    val namaUsaha: String,
    val jumlah: Long
)

data class PageRekapUmkmOrderResponse(
    val content: List<TabelRekapUmkmOrderResponse>,
    val page: PageInfo,
    val totalCetak: Long
)

data class TabelRekapStikerOrderResponse(
    val id: String,
    val namaAnycut: String?,
    val namaUsaha: String,
    val namaStiker: String,
    val jumlah: Long
)

data class PageRekapStikerOrderResponse(
    val content: List<TabelRekapStikerOrderResponse>,
    val page: PageInfo,
    val totalCetak: Long
)