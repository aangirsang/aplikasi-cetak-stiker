package com.girsang.stiker.controller

import com.girsang.stiker.model.dto.request.DataOrderanRequest
import com.girsang.stiker.model.dto.response.DataOrderanResponse
import com.girsang.stiker.model.dto.response.DataOrderanRinciResponse
import com.girsang.stiker.model.dto.response.DataTabelOrderanResponse
import com.girsang.stiker.model.dto.response.DataTabelOrderanRinciResponse
import com.girsang.stiker.model.dto.response.OrderanTabelPageResponse
import com.girsang.stiker.model.dto.response.OrderanTabelResponse
import com.girsang.stiker.model.dto.response.PageOrderRinciResponse
import com.girsang.stiker.model.dto.response.PageRekapStikerOrderResponse
import com.girsang.stiker.model.dto.response.PageRekapUmkmOrderResponse
import com.girsang.stiker.model.dto.response.download.orderan.RekapOrderanBulananResponse
import com.girsang.stiker.service.orderan.DataOrderanService
import com.girsang.stiker.service.orderan.LaporanOrderanService
import org.springframework.data.domain.PageRequest
import org.springframework.data.web.PagedModel
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate


@RestController
@RequestMapping("/api/data-orderan")
class DataOrderanController(
    private val serviceOrder: DataOrderanService,
    private val service: LaporanOrderanService
) {
    @GetMapping
    fun semuaData(): ResponseEntity<List<DataOrderanResponse>> =
        ResponseEntity.ok(serviceOrder.semuaOrderan())

    @GetMapping("/tabel")
    fun semuaDataTabel(): ResponseEntity<List<DataTabelOrderanResponse>> =
        ResponseEntity.ok(serviceOrder.semuaTabelOrderan())

    @GetMapping("/tanggal")
    fun cariOrderanByTanggal(

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAwal: LocalDate?,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAkhir: LocalDate?

    ): List<DataOrderanResponse> {
        return serviceOrder.cariOrderanByTanggal(tanggalAwal, tanggalAkhir)
    }

    @GetMapping("/rincian")
    fun semuaRincian(): ResponseEntity<List<DataOrderanRinciResponse>> =
        ResponseEntity.ok(serviceOrder.semuaRinci())

    @GetMapping("/rincian/{id}")
    fun semuaRincianTabel(@PathVariable id: String): ResponseEntity<List<DataTabelOrderanRinciResponse>> =
        ResponseEntity.ok(serviceOrder.semuaTabelRinci(id))

    @GetMapping("/{id}")
    fun cariId(
        @PathVariable id: String
    ): ResponseEntity<DataOrderanResponse> =
        ResponseEntity.ok(serviceOrder.cariId(id))

    @PostMapping
    fun simpanData(
        @RequestBody request: DataOrderanRequest
    ): ResponseEntity<DataOrderanResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(serviceOrder.simpan(request))

    @PutMapping("/{id}")
    fun ubahData(
        @PathVariable id: String,
        @RequestBody request: DataOrderanRequest
    ): ResponseEntity<DataOrderanResponse> =
        ResponseEntity.ok(serviceOrder.ubah(id, request))

    @DeleteMapping("/{id}")
    fun hapusData(
        @PathVariable id: String
    ): ResponseEntity<Void> {
        serviceOrder.hapus(id)
        return ResponseEntity.noContent().build()
    }

    @GetMapping("/faktur")
    fun generateFaktur(): Map<String, String> {
        return mapOf(
            "faktur" to serviceOrder.generateFaktur()
        )
    }

    @GetMapping("/laporan")
    fun getLaporan(

        @RequestParam kategori: String,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAwal: LocalDate?,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAkhir: LocalDate?

    ): Any {

        return when (kategori.uppercase()) {

            "UMKM" ->
                service.getRekapUmkm(tanggalAwal, tanggalAkhir)

            "STIKER" ->
                service.getRekapStiker(tanggalAwal, tanggalAkhir)

            else ->
                service.getSemua(tanggalAwal, tanggalAkhir)
        }
    }

    @GetMapping("/rekap-bulanan")
    fun getRekapBulanan(

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAwal: LocalDate?,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAkhir: LocalDate?
    ): List<RekapOrderanBulananResponse> {
        return service.getRekapOrderanBulanan(tanggalAwal, tanggalAkhir)
    }

    //yang baru
    @GetMapping("/data-tabel")
    fun tabelDataOrderan(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): OrderanTabelPageResponse {
        return serviceOrder.tabelDataOrderan(awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/{id}/rincian")
    fun rincian(@PathVariable id: String): ResponseEntity<List<DataTabelOrderanRinciResponse>> =
    ResponseEntity.ok(serviceOrder.rincian(id))

    @GetMapping("/data-tabel-rinci")
    fun tabelOrderRinci(
        @RequestParam(required = false) orderId: String?,
        @RequestParam(required = false) stikerId: String?,
        @RequestParam(required = false) umkmId: String?,
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): PageOrderRinciResponse {
        return serviceOrder.tabelOrderRinci(orderId, stikerId, umkmId, awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/data-rekap-umkm")
    fun tabelRekapOrderUmkm(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): PageRekapUmkmOrderResponse {
        return serviceOrder.tabelRekapOrderUmkm(awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/data-rekap-stiker")
    fun tabelRekapOrderStiker(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): PageRekapStikerOrderResponse {
        return serviceOrder.tabelRekapOrderStiker(awal, akhir, kata, sort, page, size)
    }
}