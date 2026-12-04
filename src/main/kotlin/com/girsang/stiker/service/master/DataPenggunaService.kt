package com.girsang.stiker.service.master

import com.girsang.stiker.model.mapper.MasterDataMapper
import com.girsang.stiker.model.dto.request.DataPenggunaRequest
import com.girsang.stiker.model.dto.request.UbahProfilRequest
import com.girsang.stiker.model.dto.response.DataPenggunaResponse
import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.dto.response.TabelPenggunaPageResponse
import com.girsang.stiker.model.dto.response.TabelPenggunaResponse
import com.girsang.stiker.model.dto.response.TabelRekapPembelianRinciPageResponse
import com.girsang.stiker.model.entity.DataPengguna
import com.girsang.stiker.repository.DataLevelRepository
import com.girsang.stiker.repository.DataPenggunaRepository
import com.girsang.stiker.service.EntityDeletionService
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException


@Service
class DataPenggunaService(
    private val repoPengguna: DataPenggunaRepository,
    private val mapper: MasterDataMapper,
    private val dataLevelRepo: DataLevelRepository,
    private val deletionService: EntityDeletionService,
    private val passwordEncoder: PasswordEncoder
) {

    fun semuaPengguna(): List<DataPenggunaResponse> =
        repoPengguna.findAll().map { mapper.toResponse(it) }
    fun cariID(id: String): DataPenggunaResponse {
        val pengguna = repoPengguna.findById(id).orElseThrow {IllegalArgumentException("Pengguna tidak ditemukan")}
        return mapper.toResponse(pengguna)
    }

    fun tabelDataPengguna(
        kata: String?,
        sortParam: String?,
        page: Int,
        size: Int
    ): TabelPenggunaPageResponse {
        val sort = buatSort(
            sortParam, SORT_PENGGUNA,
            Sort.by(Sort.Direction.ASC, "namaLengkap").and(Sort.by(Sort.Direction.DESC, "id"))
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoPengguna.findTabelPengguna(kataBersih, pageable)

        return TabelPenggunaPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages)
        )
    }

    fun simpan(request: DataPenggunaRequest): DataPenggunaResponse {
        if (repoPengguna.existsByNamaPengguna(request.namaPengguna)) {
            throw IllegalArgumentException("Nama pengguna sudah digunakan")
        }

        val level =
            dataLevelRepo.findById(
                request.dataLevelId
            ).orElseThrow()

        val pengguna =
            DataPengguna(
                namaLengkap = request.namaLengkap,
                namaPengguna = request.namaPengguna,
                kataSandi = passwordEncoder.encode( request.kataSandi),
                status = request.status,
                pathGambar = request.pathGambar,
                dataLevel = level
            )

        val simpan = repoPengguna.save(pengguna)

        return mapper.toResponse(simpan)
    }
    fun update(id: String, request: DataPenggunaRequest): DataPenggunaResponse {

        val dataLama = repoPengguna.findById(id).orElseThrow {
            NoSuchElementException(
                "Data pengguna dengan id $id tidak ditemukan"
            )
        }

        // cek username duplicate
        val usernameDipakai =
            repoPengguna.existsByNamaPenggunaAndIdNot(
                request.namaPengguna,
                id
            )

        if (usernameDipakai) {
            throw IllegalArgumentException(
                "Nama pengguna sudah digunakan"
            )
        }

        dataLama.namaLengkap =
            request.namaLengkap

        dataLama.namaPengguna =
            request.namaPengguna

        dataLama.status =
            request.status

        dataLama.pathGambar =
            request.pathGambar

        val level =
            dataLevelRepo.findById(
                request.dataLevelId
            ).orElseThrow()

        dataLama.dataLevel = level

        // hanya update password jika diisi
        if(request.kataSandi.isNotBlank()){
            dataLama.kataSandi =
                passwordEncoder.encode(
                    request.kataSandi
                )
        }

        val simpan = repoPengguna.save(dataLama)
        return mapper.toResponse(simpan)
    }
    fun hapus(id: String){
        if( (!repoPengguna.existsById(id)))  throw NoSuchElementException("Data tidak ditemukan")
        deletionService.safeDelete(DataPengguna::class.java, id)
    }
    // 🔐 Fungsi Login
    fun login(
        namaPengguna: String,
        kataSandi: String
    ): DataPengguna? {

        val pengguna =
            repoPengguna.findByNamaPengguna(
                namaPengguna
            ) ?: return null

        if (!pengguna.status) {
            return null
        }

        if (
            !passwordEncoder.matches(
                kataSandi,
                pengguna.kataSandi
            )
        ) {
            return null
        }

        return pengguna
    }
    fun gantiPassword(username: String, passwordLama: String, passwordBaru: String) {
        val pengguna = repoPengguna.findByNamaPengguna(username)
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND)

        if (!passwordEncoder.matches(passwordLama, pengguna.kataSandi)) {
            throw IllegalArgumentException("Password lama salah")
        }

        pengguna.kataSandi = passwordEncoder.encode(passwordBaru)
        repoPengguna.save(pengguna)
    }
    fun ubahProfil(username: String, request: UbahProfilRequest) {
        val pengguna = repoPengguna.findByNamaPengguna(username)
            ?: throw NoSuchElementException("Pengguna tidak ditemukan")

        val baru = request.namaPengguna.trim()
        require(baru.isNotEmpty()) { "Nama pengguna tidak boleh kosong" }

        if (baru != pengguna.namaPengguna &&
            repoPengguna.existsByNamaPengguna(baru)) {
            throw IllegalArgumentException("Nama pengguna sudah dipakai")
        }

        pengguna.namaPengguna = baru
        pengguna.pathGambar = request.pathGambar
        repoPengguna.save(pengguna)
    }

    fun buatSort(param: String?, peta: Map<String, String>, default: Sort): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", ignoreCase = true))
            Sort.Direction.DESC else Sort.Direction.ASC
        return Sort.by(arah, path).and(Sort.by(Sort.Direction.DESC, "id"))
    }
    private val SORT_PENGGUNA = mapOf(
        "namaLengkap"  to "namaLengkap",
        "namaPengguna" to "namaPengguna",
        "level"        to "dataLevel.level",
        "status"       to "status"
    )
}