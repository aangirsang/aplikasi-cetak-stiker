package com.girsang.stiker.model.dto.response

data class DataUmkmResponse(
    val id: String,
    val namaUsaha: String,
    val namaPemilik: String,
    val kategoriId: String,
    val kategori: String,
    val deskripsi: String? = "-",
    val noKtp: String,
    val jenisKelamin: Boolean,
    val tglLahir: Long,
    val noTelpon: String? = "-",
    val email: String,
    val alamat: String? = "-",
    val whatsapp: String? = "-",
    val instagram: String? = "-",
    val facebook: String? = "-",
    val tiktok: String? = "-",
    val status: Boolean,
    val tglRegistrasi: Long
)

data class TabelUmkmResponse(
    val id: String,
    val namaUsaha: String,
    val namaPemilik: String,
    val noTelpon: String? = "-",
    val kategori: String,
    val status: Boolean,
)

data class TabelUmkmPageResponse(
    val content: List<TabelUmkmResponse>,
    val page: PageInfo
)

data class TabelUmkmRincianResponse(
    val email: String,
    val facebook: String? = "-",
    val instagram: String? = "-",
    val tiktok: String? = "-",
    val alamat: String? = "-",
    val tglRegistrasi: Long
)