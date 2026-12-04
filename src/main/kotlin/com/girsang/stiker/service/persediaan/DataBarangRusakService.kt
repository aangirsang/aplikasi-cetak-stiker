package com.girsang.stiker.service.persediaan

import com.girsang.stiker.config.JenisRiwayatStok
import com.girsang.stiker.model.dto.request.BarangRusakRequest
import com.girsang.stiker.model.dto.response.BarangRusakResponse
import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.dto.response.TabelBarangRusakPageResponse
import com.girsang.stiker.model.entity.DataBarangRusak
import com.girsang.stiker.model.mapper.DataBarangMapper
import com.girsang.stiker.repository.DataBarangRepository
import com.girsang.stiker.repository.DataBarangRusakRepository
import com.girsang.stiker.repository.DataPenggunaRepository
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class DataBarangRusakService(
    private val repoBarangRusak: DataBarangRusakRepository,
    private val repoBarang: DataBarangRepository,
    private val repoPengguna: DataPenggunaRepository,
    private val mapper: DataBarangMapper,
    private val stokService: StokService
) {

    @Transactional(readOnly = true)
    fun semuaBarangRusak(): List<BarangRusakResponse> =
        repoBarangRusak.findAll().map { mapper.toResponse(it) }

    @Transactional(readOnly = true)
    fun tabelBarangRusak(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,          // baru
        page: Int,
        size: Int
    ): TabelBarangRusakPageResponse {
        val sort = buatSort(
            sortParam,
            SORT_BARANGRUSAK,
            Sort.by(Sort.Direction.DESC, "tanggal")
                .and(Sort.by(Sort.Direction.DESC, "id"))
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoBarangRusak.findTabelBarangRusaks(awal, akhir, kataBersih, pageable)

        return TabelBarangRusakPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages)
        )
    }

    @Transactional(readOnly = true)
    fun cariId(id: String): BarangRusakResponse {
        val entity = repoBarangRusak.findById(id)
            .orElseThrow { throw IllegalArgumentException("ID $id tidak ditemukan!!") }

        return mapper.toResponse(entity)
    }

    fun simpanBarangRusak(request: BarangRusakRequest): BarangRusakResponse {
        val pengguna = repoPengguna.findById(request.idPengguna)
            .orElseThrow { IllegalArgumentException("Data Pengguna dengan ID ${request.idPengguna} tidak ditemukan!!") }

        val barang = repoBarang.findById(request.idBarang)
            .orElseThrow { IllegalArgumentException("Data barang dengan ID ${request.idBarang} tidak ditemukan!!") }

        val barangRusak = DataBarangRusak(
            dataPengguna = pengguna,
            dataBarang = barang,
            tanggal = System.currentTimeMillis(),
            jumlah = request.jumlah,
            catatan = request.catatan,
            pathGambar = request.pathGambar
        )

        val simpan = repoBarangRusak.save(barangRusak)

        stokService.kurangiStok(
            barangId = request.idBarang,
            jumlah = request.jumlah,
            jenis = JenisRiwayatStok.BARANG_RUSAK,
            referensiId = simpan.id,
            pengguna = pengguna,
            keterangan = "Barang Rusak"
        )

        return mapper.toResponse(simpan)
    }

    fun ubahBarangRusak(id: String, request: BarangRusakRequest): BarangRusakResponse {
        val dataLama = repoBarangRusak.findById(id)
            .orElseThrow { IllegalArgumentException("Data barang dengan ID $id tidak ditemukan!!") }

        val pengguna = repoPengguna.findById(request.idPengguna)
            .orElseThrow { IllegalArgumentException("Data Pengguna dengan ID ${request.idPengguna} tidak ditemukan!!") }

        val barang = repoBarang.findById(request.idBarang)
            .orElseThrow { IllegalArgumentException("Data barang dengan ID ${request.idBarang} tidak ditemukan!!") }

        dataLama.apply {
            dataPengguna = pengguna
            dataBarang = barang
            tanggal = System.currentTimeMillis()
            jumlah = request.jumlah
            catatan = request.catatan
            pathGambar = request.pathGambar
        }

        val simpan = repoBarangRusak.save(dataLama)

        stokService.ubahStok(
            referensiId = simpan.id,
            barangId = request.idBarang,
            jumlahBaru = -request.jumlah,
            pengguna = pengguna,
            keterangan = "Edit Barang Rusak"
        )

        return mapper.toResponse(simpan)
    }

    fun hapusBarangRusak(id: String) {
        val dataLama = repoBarangRusak.findById(id)
            .orElseThrow { IllegalArgumentException("Data barang dengan ID $id tidak ditemukan!!") }

        stokService.hapusStok(
            referensiId = dataLama.id,
            barangId = dataLama.dataBarang.id,
        )

        repoBarangRusak.deleteById(id)
    }

    private fun buatSort(param: String?, peta: Map<String, String>, default: Sort): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", true)) Sort.Direction.DESC else Sort.Direction.ASC
        return Sort.by(arah, path).and(Sort.by(Sort.Direction.DESC, "id"))
    }

    private val SORT_BARANGRUSAK = mapOf(
        "tanggal"       to "tanggal",
        "namaPengguna"  to "dataPengguna.namaPengguna",
        "namaBarang"    to "dataBarang.namaBarang",
        "jumlah"        to "jumlah"
    )
}