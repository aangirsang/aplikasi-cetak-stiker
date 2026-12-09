package com.girsang.stiker.service.persediaan

import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.mapper.DataBarangMapper
import com.girsang.stiker.model.dto.response.RiwayatStokResponse
import com.girsang.stiker.model.dto.response.TabelBarangPageResponse
import com.girsang.stiker.model.entity.DataBarang
import com.girsang.stiker.repository.DataBarangRepository
import com.girsang.stiker.repository.DataRiwayatStokRepository
import com.girsang.stiker.service.EntityDeletionService
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.http.ResponseEntity
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.RequestBody
import kotlin.collections.component1
import kotlin.collections.component2

@Service
@Transactional
class DataBarangService(
    private val dataBarangRepository: DataBarangRepository,
    private val repoRiwayat: DataRiwayatStokRepository,
    private val mapper: DataBarangMapper,
    private val deletionService: EntityDeletionService
) {

    @Transactional(readOnly = true)
    fun semuaBarang(): List<DataBarang> = dataBarangRepository.findAll()

    @Transactional
    fun tabelBarang(
        kata: String?,
        sortParam: String?,          // baru
        page: Int,
        size: Int
    ): TabelBarangPageResponse {
        val sort = buatSort(
            sortParam,
            SORT_BARANG,
            Sort.by(Sort.Direction.DESC, "namaBarang")
                .and(Sort.by(Sort.Direction.DESC, "id"))
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = dataBarangRepository.findTabelBarang(kataBersih, pageable)

        return TabelBarangPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages)
        )
    }

    @Transactional(readOnly = true)
    fun cariIdBarang(id: String): DataBarang {
        val dataBarang = dataBarangRepository.findById(id).orElseThrow {
            NoSuchElementException ("Data Barang dengan ID $id tidak ditemukan!!")
        }
        return dataBarang
    }

    fun simpanDataBarang(@RequestBody dataBarang: DataBarang): ResponseEntity<DataBarang> {
        if(dataBarangRepository.existsByNamaBarangIgnoreCase(dataBarang.namaBarang)){
            throw IllegalArgumentException("Data Barang ${dataBarang.namaBarang} sudah ada!!")
        }
        val dataBarang = DataBarang(
            namaBarang = dataBarang.namaBarang,
            stokBarang = dataBarang.stokBarang
        )
        val simpanDataBarang = dataBarangRepository.save(dataBarang)
        return ResponseEntity.ok(simpanDataBarang)
    }

    fun updateDataBarang(id: String, @RequestBody dataBarang: DataBarang): ResponseEntity<DataBarang> {
        val dataLama = dataBarangRepository.findById(id).orElseThrow() {
            throw IllegalArgumentException("Data Barang dengan ID ${dataBarang.id} tidak ditemukan!!")
        }
        if(dataBarangRepository.existsByNamaBarangIgnoreCaseAndIdNot(dataBarang.namaBarang, id)) {
            throw IllegalArgumentException("Data Barang ${dataBarang.namaBarang} sudah ada!!")
        }

        dataLama.apply {
            dataLama.namaBarang = dataBarang.namaBarang
            dataLama.stokBarang = dataBarang.stokBarang
        }
        val updatedDataBarang = dataBarangRepository.save(dataLama)
        return ResponseEntity.ok(updatedDataBarang)
    }
    fun hapusDataBarang(id: String) {
        if (!dataBarangRepository.existsById(id)) throw NoSuchElementException("Data Barang dengan ID ${id} tidak ditemukan!!")
        deletionService.safeDelete(DataBarang::class.java, id)
    }

    // RIWAYAT STOK
    @Transactional(readOnly = true)
    fun semuaRiwayat(): List<RiwayatStokResponse> =
        repoRiwayat.findAllByOrderByTanggalDesc().map { mapper.toResponse(it) }

    @Transactional(readOnly = true)
    fun semuaRiwayatTerakhir(): List<RiwayatStokResponse> {

        return repoRiwayat.findAll()
            .groupBy { it.referensiId to it.dataBarang.id }
            .mapNotNull { (_, list) ->
                list.maxByOrNull { it.tanggal }
            }
            .sortedByDescending { it.tanggal }
            .map(mapper::toResponse)
    }

    @Transactional(readOnly = true)
    fun riwayatBarang(barangId: String): List<RiwayatStokResponse> {
        return repoRiwayat
            .findByDataBarangId(barangId)
            .map { mapper.toResponse(it) }
    }

    private fun buatSort(param: String?, peta: Map<String, String>, default: Sort): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", true)) Sort.Direction.DESC else Sort.Direction.ASC
        return Sort.by(arah, path).and(Sort.by(Sort.Direction.DESC, "id"))
    }

    private val SORT_BARANG = mapOf(
        "namaBarang"    to "namaBarang",
        "stokBarang"    to "stokBarang"
    )
}