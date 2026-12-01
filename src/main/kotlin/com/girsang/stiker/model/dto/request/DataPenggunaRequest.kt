package com.girsang.stiker.model.dto.request

data class DataPenggunaRequest (
    val namaLengkap: String,
    val namaPengguna: String,
    val kataSandi: String,
    val status: Boolean,
    val pathGambar: String,
    val dataLevelId: String
)

data class GantiPasswordRequest (
    val passwordLama: String,
    val passwordBaru: String
)

data class UbahProfilRequest(
    val namaPengguna: String,
    val pathGambar: String = ""
)