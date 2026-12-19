package com.girsang.stiker.service.orderan

import com.girsang.stiker.config.JenisRiwayatStok
import com.girsang.stiker.model.dto.request.DataOrderanRequest
import com.girsang.stiker.model.dto.request.DataOrderanRinciRequest
import com.girsang.stiker.model.dto.response.DataOrderanResponse
import com.girsang.stiker.model.dto.response.DataOrderanRinciResponse
import com.girsang.stiker.model.dto.response.DataTabelOrderanResponse
import com.girsang.stiker.model.dto.response.DataTabelOrderanRinciResponse
import com.girsang.stiker.model.dto.response.OrderanTabelPageResponse
import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.dto.response.PageOrderRinciResponse
import com.girsang.stiker.model.dto.response.PageRekapStikerOrderResponse
import com.girsang.stiker.model.dto.response.PageRekapUmkmOrderResponse
import com.girsang.stiker.model.entity.DataOrderan
import com.girsang.stiker.model.entity.DataOrderanRinci
import com.girsang.stiker.model.mapper.DataOrderanMapper
import com.girsang.stiker.repository.DataOrderanRepository
import com.girsang.stiker.repository.DataOrderanRinciRepository
import com.girsang.stiker.repository.DataPenggunaRepository
import com.girsang.stiker.repository.DataStikerRepository
import com.girsang.stiker.repository.DataUmkmRepository
import com.girsang.stiker.service.persediaan.StokService
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Pageable
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.JpaSort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@Service
@Transactional
class DataOrderanService(
    private val repoOrder: DataOrderanRepository,
    private val repoRinci: DataOrderanRinciRepository,
    private val repoStiker: DataStikerRepository,
    private val repoPengguna: DataPenggunaRepository,
    private val repoUmkm: DataUmkmRepository,
    private val mapper: DataOrderanMapper,
    private val stokService: StokService
) {

    @Transactional(readOnly = true)
    fun semuaOrderan(): List<DataOrderanResponse> =
        repoOrder.findAllLengkap().map { mapper.toResponse(it) }

    @Transactional(readOnly = true)
    fun semuaTabelOrderan(): List<DataTabelOrderanResponse> =
        repoOrder.findAll().map { mapper.toResponseTabel(it) }

    @Transactional(readOnly = true)
    fun cariOrderanByTanggal(
        tanggalAwal: LocalDate?,
        tanggalAkhir: LocalDate?,
    ): List<DataOrderanResponse> {
        val awal = toStartMillis(tanggalAwal)
        val akhir = toEndMillis(tanggalAkhir)

        return repoOrder.findByTanggal(awal, akhir)
            .map {mapper.toResponse(it) }
    }

    @Transactional(readOnly = true)
    fun semuaRinci(): List<DataOrderanRinciResponse> =
        repoRinci.findAll().map { mapper.toResponse(it) }

    @Transactional(readOnly = true)
    fun semuaTabelRinci(idOrder: String): List<DataTabelOrderanRinciResponse> =
        repoRinci.findByDataOrderanId(idOrder).map { mapper.toTabelResponse(it) }

    @Transactional(readOnly = true)
    fun cariId(id: String): DataOrderanResponse {
        val entity = repoOrder.findById(id)
            .orElseThrow { throw IllegalArgumentException("Data Orderan dengan ID $id tidak ditemukan!!") }

        return mapper.toResponse(entity)
    }

    fun simpan(request: DataOrderanRequest): DataOrderanResponse {

        val pengguna = repoPengguna.findById(request.dataPenggunaId)
            .orElseThrow { throw IllegalArgumentException("Data Pengguna dengan ID ${request.dataPenggunaId} tidak ditemukan!!") }

        val umkm = repoUmkm.findById(request.dataUmkmId)
            .orElseThrow { throw IllegalArgumentException("Data Umkm dengan ID ${request.dataUmkmId} tidak ditemukan!!") }

        val orderan = DataOrderan(
            dataPengguna = pengguna,
            dataUMKM = umkm,
            faktur = generateFaktur(),
            tanggal = System.currentTimeMillis(),
            totalStiker = 0
        )

        orderan.rincian = request.rincian
            .map { buatRincian(orderan, it) }
            .toMutableList()

        orderan.totalStiker = hitungStiker(orderan.rincian)

        val simpan = repoOrder.save(orderan)

        simpan.rincian.forEach {
            stokService.kurangiStok(
                barangId = it.dataStiker.dataBarang.id,
                jumlah = it.jumlah.toLong(),
                jenis = JenisRiwayatStok.ORDER,
                referensiId = it.id,
                pengguna = pengguna,
                keterangan = "Order Stiker ${it.dataStiker.namaStiker}"
            )
        }
        
        return mapper.toResponse(simpan)
    }

    fun ubah(id: String, request: DataOrderanRequest): DataOrderanResponse {

        val orderan = repoOrder.findById(id)
            .orElseThrow {
                IllegalArgumentException("Orderan tidak ditemukan")
            }

        val pengguna = repoPengguna.findById(request.dataPenggunaId)
            .orElseThrow {
                IllegalArgumentException("Pengguna tidak ditemukan")
            }


        val umkm = repoUmkm.findById(request.dataUmkmId)
            .orElseThrow { throw IllegalArgumentException("Data Umkm dengan ID ${request.dataUmkmId} tidak ditemukan!!") }

        // Kembalikan stok lama
        orderan.rincian.forEach {
            stokService.hapusStok(
                referensiId = it.id,
                barangId = it.dataStiker.dataBarang.id
            )
        }

        orderan.rincian.clear()

        orderan.dataPengguna = pengguna
        orderan.dataUMKM = umkm

        orderan.rincian.addAll(
            request.rincian.map {
                buatRincian(orderan, it)
            }
        )
        orderan.totalStiker = hitungStiker(orderan.rincian)

        val simpan = repoOrder.save(orderan)

        simpan.rincian.forEach {
            stokService.kurangiStok(
                barangId = it.dataStiker.dataBarang.id,
                jumlah = it.jumlah.toLong(),
                jenis = JenisRiwayatStok.ORDER,
                referensiId = it.id,
                pengguna = pengguna,
                keterangan = "Order Stiker ${it.dataStiker.namaStiker}"
            )
        }

        return mapper.toResponse(simpan)
    }

    fun hapus(id: String) {

        val orderan = repoOrder.findById(id)
            .orElseThrow {
                IllegalArgumentException("Orderan tidak ditemukan")
            }

        orderan.rincian.forEach {
            stokService.hapusStok(
                referensiId = it.id,
                barangId = it.dataStiker.dataBarang.id
            )
        }

        repoOrder.deleteById(id)
    }

    private fun buatRincian(
        orderan: DataOrderan,
        request: DataOrderanRinciRequest
    ): DataOrderanRinci {
        val stiker = repoStiker.findById(request.dataStikerId)
            .orElseThrow { throw IllegalArgumentException("Data Stiker dengan ID ${request.dataStikerId} tidak ditemukan!!") }

        return DataOrderanRinci(
            id = "",
            dataOrderan = orderan,
            dataStiker = stiker,
            jumlah = request.jumlah
        )
    }

    private fun hitungStiker(
        rincian: List<DataOrderanRinci>
    ): Int {
        return rincian.sumOf { it.jumlah }
    }

    fun generateFaktur(): String {

        val now = LocalDate.now()

        val tahun = now.format(DateTimeFormatter.ofPattern("yy"))
        val tahunBulan = now.format(DateTimeFormatter.ofPattern("yyMM"))

        // Dipakai untuk mencari nomor terakhir dalam tahun yang sama
        val searchPrefix = "RBBB-$tahun"

        val last = repoOrder
            .findTopByFakturStartingWithOrderByFakturDesc(searchPrefix)

        val nomor = if (last == null) {
            1
        } else {
            // Ambil 4 digit terakhir sebagai nomor urut
            last.faktur.takeLast(4).toInt() + 1
        }

        return "RBBB-$tahunBulan${nomor.toString().padStart(4, '0')}"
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

    //yang baru
    @Transactional(readOnly = true)
    fun tabelDataOrderan(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,
        page: Int,
        size: Int
    ): OrderanTabelPageResponse {
        val sort = buatSort(
            sortParam,
            SORT_ORDER,
            Sort.by(Sort.Direction.DESC, "o.tanggal")
                .and(Sort.by(Sort.Direction.DESC, "o.id")),
            pemecah = "o.id"
        )

        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoOrder.findTabelOrder(awal, akhir, kataBersih, pageable)
        val total = repoOrder.totalCetak(awal, akhir, kataBersih)

        return OrderanTabelPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages),
            totalCetak = total
        )
    }

    @Transactional(readOnly = true)
    fun rincian(id: String): List<DataTabelOrderanRinciResponse> = repoRinci.findByOrderanId(id).map { mapper.toTabelResponse(it) }

    @Transactional(readOnly = true)
    fun tabelOrderRinci(
        orderId: String?,
        stikerId: String?,
        umkmId: String?,
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,
        page: Int,
        size: Int
    ): PageOrderRinciResponse {
        val sort = buatSort(
            sortParam,
            SORT_ORDER_RINCI,
            Sort.by(Sort.Direction.DESC, "o.tanggal")
                .and(Sort.by(Sort.Direction.DESC, "r.id")),
            pemecah = "r.id"
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoRinci.tabelOrderRinci(orderId, stikerId, umkmId, awal, akhir, kataBersih, pageable)

        return PageOrderRinciResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages),
            totalCetak = repoRinci.totalCetakRinci(orderId, stikerId, umkmId, awal, akhir, kataBersih)
        )
    }

    @Transactional(readOnly = true)
    fun tabelRekapOrderUmkm(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,
        page: Int,
        size: Int
    ): PageRekapUmkmOrderResponse {
        val sort = buatSort(
            sortParam,
            SORT_ORDER_UMKM,
            Sort.by(Sort.Direction.ASC, "u.namaUsaha")
                .and(Sort.by(Sort.Direction.DESC, "u.id")),
            pemecah = "u.id"
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoRinci.tabelRekapOrderUmkm(awal, akhir, kataBersih, pageable)

        return PageRekapUmkmOrderResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages),
            totalCetak = repoRinci.totalCetakUmkm(awal, akhir, kataBersih)
        )
    }

    @Transactional(readOnly = true)
    fun tabelRekapOrderStiker(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,
        page: Int,
        size: Int
    ): PageRekapStikerOrderResponse {
        val sort = buatSort(
            sortParam,
            SORT_ORDER_STIKER,
            Sort.by(Sort.Direction.ASC, "s.namaStiker")
                .and(Sort.by(Sort.Direction.DESC, "s.id")),
            pemecah = "s.id"
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoRinci.tabelRekapOrderStiker(awal, akhir, kataBersih, pageable)

        return PageRekapStikerOrderResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages),
            totalCetak = repoRinci.totalCetakStiker(awal, akhir, kataBersih)
        )
    }


    private fun buatSort(
        param: String?,
        peta: Map<String, String>,
        default: Sort,
        pemecah: String = "id"
    ): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", true)) Sort.Direction.DESC else Sort.Direction.ASC
        return JpaSort.unsafe(arah, path).and(JpaSort.unsafe(Sort.Direction.DESC, pemecah))
    }

    private val SORT_ORDER = mapOf(
        "tanggal"       to "tanggal",
        "faktur"        to "faktur",
        "namaUsaha"     to "dataUMKM.namaUsaha",
        "totalStiker"   to "totalStiker"
    )

    private val SORT_ORDER_RINCI = mapOf(
        "tanggal"       to "o.tanggal",
        "faktur"        to "o.faktur",
        "namaUsaha"     to "u.namaUsaha",
        "namaAnycut"    to "s.namaAnycut",
        "namaStiker"    to "s.namaStiker",
        "jumlah"        to "r.jumlah"
    )

    private val SORT_ORDER_UMKM = mapOf(
        "namaUsaha"     to "u.namaUsaha",
        "jumlah"        to "SUM(r.jumlah)"
    )

    private val SORT_ORDER_STIKER = mapOf(
        "namaUsaha"  to "u.namaUsaha",
        "namaAnycut" to "s.namaAnycut",
        "namaStiker" to "s.namaStiker",
        "jumlah"     to "SUM(r.jumlah)"
    )
}