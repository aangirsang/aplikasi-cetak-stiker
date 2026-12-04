package com.girsang.stiker.controller

import com.girsang.stiker.model.dto.request.PembelianRequest
import com.girsang.stiker.model.dto.response.NewTabelPembelianRinciPageResponse
import com.girsang.stiker.model.dto.response.PembelianResponse
import com.girsang.stiker.model.dto.response.PembelianRinciResponse
import com.girsang.stiker.model.dto.response.TabelPembelianPageResponse
import com.girsang.stiker.model.dto.response.TabelPembelianRinciResponse
import com.girsang.stiker.model.dto.response.TabelRekapPembelianRinciPageResponse
import com.girsang.stiker.service.persediaan.DataPembelianService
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
@RequestMapping("/api/data-pembelian")
class DataPembelianController (
    private val pembelianService: DataPembelianService
){
    @GetMapping
    fun semua(): ResponseEntity<List<PembelianResponse>> =
        ResponseEntity.ok(pembelianService.semuaDataPembelian())

    @GetMapping("/rincian")
    fun rincian(): ResponseEntity<List<PembelianRinciResponse>> =
        ResponseEntity.ok(pembelianService.semuaRinci())

    @GetMapping("/{id}")
    fun cariId(
        @PathVariable id: String
    ): ResponseEntity<PembelianResponse> =
        ResponseEntity.ok(pembelianService.cariId(id))

    @PostMapping
    fun simpan(
        @RequestBody request: PembelianRequest
    ): ResponseEntity<PembelianResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(pembelianService.simpan(request))

    @PutMapping("/{id}")
    fun ubah(
        @PathVariable id: String,
        @RequestBody request: PembelianRequest
    ): ResponseEntity<PembelianResponse> =
        ResponseEntity.ok(
            pembelianService.ubah(id, request)
        )

    @DeleteMapping("/{id}")
    fun hapus(
        @PathVariable id: String
    ): ResponseEntity<Void> {
        pembelianService.hapus(id)
        return ResponseEntity.noContent().build()
    }

    //DOWNLOAD DATA
    @GetMapping("/laporan")
    fun getData(
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAwal: LocalDate?,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        tanggalAkhir: LocalDate?
    ): Any {
        return pembelianService.getSemua(tanggalAwal, tanggalAkhir)
    }

    //YANG BARU
    @GetMapping("/data-tabel")
    fun tabelDataPembelian(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): TabelPembelianPageResponse {
        return pembelianService.tabelDataPembelian(awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/data-tabel-rinci")
    fun tabelDataPembelianRinci(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,        // baru
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): NewTabelPembelianRinciPageResponse {
        return pembelianService.newTabelPembelianRinci(awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/data-tabel-rekap")
    fun tabelDataPembelianRekap(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): TabelRekapPembelianRinciPageResponse {
        return pembelianService.tabelRekapPembelianRinci(awal, akhir, kata, sort, page, size)
    }

    @GetMapping("/{id}/rincian")
    fun rincianPembelian(
        @PathVariable id: String
    ): ResponseEntity<List<TabelPembelianRinciResponse>> =
        ResponseEntity.ok(pembelianService.pembelianRinci(id))
}