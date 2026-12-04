package com.girsang.stiker.service.persediaan

import com.girsang.stiker.config.JenisRiwayatStok
import com.girsang.stiker.model.dto.request.PenyesuaianStokRequest
import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.dto.response.PenyesuaianStokResponse
import com.girsang.stiker.model.dto.response.TabelPenyesuaianPageResponse
import com.girsang.stiker.model.entity.DataPenyesuaianStok
import com.girsang.stiker.model.mapper.DataBarangMapper
import com.girsang.stiker.repository.DataBarangRepository
import com.girsang.stiker.repository.DataPenggunaRepository
import com.girsang.stiker.repository.PenyesuaianStokRepository
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.time.ZoneId

@Service
@Transactional
class PenyesuaianStokService(
    private val repoPenyesuaian: PenyesuaianStokRepository,
    private val repoBarang: DataBarangRepository,
    private val repoPengguna: DataPenggunaRepository,
    private val mapper: DataBarangMapper,
    private val stokService: StokService
) {
    @Transactional(readOnly = true)
    fun semuaPenyesuaian(): List<PenyesuaianStokResponse> =
        repoPenyesuaian.findAll().map { mapper.toResponse(it) }

    @Transactional(readOnly = true)
    fun tabelPenyesuaianStok(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,          // baru
        page: Int,
        size: Int
    ): TabelPenyesuaianPageResponse {
        val sort = buatSort(
            sortParam,
            SORT_PENYESUAIAN,
            Sort.by(Sort.Direction.DESC, "dataPenyesuaianStok.tanggal")
                .and(Sort.by(Sort.Direction.DESC, "id"))
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoPenyesuaian.findTabelPenyesuaianStok(awal, akhir, kataBersih, pageable)

        return TabelPenyesuaianPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages)
        )
    }

    @Transactional(readOnly = true)
    fun cariId(id: String): PenyesuaianStokResponse {
        val entity = repoPenyesuaian.findById(id)
            .orElseThrow { throw IllegalArgumentException("Data ID $id tidak ditemukan!!") }

        return mapper.toResponse(entity)
    }

    fun simpanData(request: PenyesuaianStokRequest): PenyesuaianStokResponse {
        val barang = repoBarang.findById(request.dataBarangId)
            .orElseThrow { throw IllegalArgumentException("Data ID ${request.dataBarangId} tidak ditemukan!!") }

        val pengguna = repoPengguna.findById(request.dataPenggunaId)
            .orElseThrow { throw IllegalArgumentException("Data ID ${request.dataPenggunaId} tidak ditemukan!!") }

        val penyesuaian = DataPenyesuaianStok(
            dataBarang = barang,
            dataPengguna = pengguna,
            tanggal = System.currentTimeMillis(),
            stokSistem = request.stokSistem,
            stokFisik = request.stokFisik,
            selisih = request.selisih,
            pathGambar = request.pathGambar,
            alasan = request.alasan

        )

        val simpanData = repoPenyesuaian.save(penyesuaian)

        stokService.tambahStok(
            barangId = simpanData.dataBarang.id,
            jumlah = simpanData.selisih,
            jenis = JenisRiwayatStok.PENYESUAIAN,
            referensiId = simpanData.id,
            pengguna = pengguna,
            keterangan = "Penyesuaian Stok"
        )

        return mapper.toResponse(simpanData)
    }

    fun ubahData(id: String, request: PenyesuaianStokRequest): PenyesuaianStokResponse {
        val dataLama = repoPenyesuaian.findById(id)
            .orElseThrow { throw IllegalArgumentException("Data Penyesuaian dengan ID $id tidak ditemukan!!") }

        val barang = repoBarang.findById(request.dataBarangId)
            .orElseThrow { throw IllegalArgumentException("Data ID ${request.dataBarangId} tidak ditemukan!!") }

        val pengguna = repoPengguna.findById(request.dataPenggunaId)
            .orElseThrow { throw IllegalArgumentException("Data ID ${request.dataPenggunaId} tidak ditemukan!!") }

        dataLama.apply {
            dataLama.dataBarang = barang
            dataLama.stokSistem = request.stokSistem
            dataLama.stokFisik = request.stokFisik
            dataLama.selisih = request.selisih
            dataLama.pathGambar = request.pathGambar
            dataLama.alasan = request.alasan
        }

        val simpanData = repoPenyesuaian.save(dataLama)

        stokService.ubahStok(
            referensiId = dataLama.id,
            barangId = dataLama.dataBarang.id,
            jumlahBaru = dataLama.selisih,
            pengguna = pengguna,
            keterangan = "Edit Penyesuaian Stok"
        )

        return mapper.toResponse(simpanData)
    }

    fun hapusData(id: String) {
        val dataLama = repoPenyesuaian.findById(id)
            .orElseThrow { throw IllegalArgumentException("Data ID $id tidak ditemukan!!") }

        stokService.hapusStok(
            referensiId = dataLama.id,
            barangId = dataLama.dataBarang.id
        )

        repoPenyesuaian.deleteById(id)
    }

    //DOWNLOAD DATA
    fun getSemua(
        awal: LocalDate?,
        akhir: LocalDate?
    ): List<PenyesuaianStokResponse> {
        val awal = toStartMillis(awal)
        val akhir = toEndMillis(akhir)

        return repoPenyesuaian.downloadPenyesuaianStok(awal, akhir)
            .map { mapper.toResponse(it) }
    }

    private fun toStartMillis(date: LocalDate?): Long? =
        date?.atStartOfDay(ZoneId.systemDefault())
            ?.toInstant()
            ?.toEpochMilli()

    private fun toEndMillis(date: LocalDate?): Long? =
        date?.plusDays(1)
            ?.atStartOfDay(ZoneId.systemDefault())
            ?.minusNanos(1)
            ?.toInstant()
            ?.toEpochMilli()

    private fun buatSort(param: String?, peta: Map<String, String>, default: Sort): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", true)) Sort.Direction.DESC else Sort.Direction.ASC
        return Sort.by(arah, path).and(Sort.by(Sort.Direction.DESC, "id"))
    }

    private val SORT_PENYESUAIAN = mapOf(
        "tanggal"       to "tanggal",
        "namaPengguna"  to "dataPengguna.namaPengguna",
        "namaBarang"      to "dataBarang.namaBarang",
        "stokSistem"      to "stokSistem",
        "stokFisik"      to "stokFisik",
        "selisih"      to "selisih",
    )
}