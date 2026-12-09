package com.girsang.stiker.controller

import com.girsang.stiker.model.dto.response.RiwayatStokResponse
import com.girsang.stiker.model.dto.response.TabelBarangPageResponse
import com.girsang.stiker.model.dto.response.TabelRiwayatPageResponse
import com.girsang.stiker.model.entity.DataBarang
import com.girsang.stiker.service.persediaan.DataBarangService
import com.girsang.stiker.service.persediaan.StokService
import jakarta.validation.Valid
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

@RestController
@RequestMapping("/api/data-barang")
class DataBarangController (
    private val dataBarangService: DataBarangService,
    private val riwayatService: StokService
){
    @GetMapping
    fun semuaDataBarang(): ResponseEntity<List<DataBarang>> =
        ResponseEntity.ok(dataBarangService.semuaBarang())

    @GetMapping("/data-tabel")
    fun tabelBarang(
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): TabelBarangPageResponse {
        return dataBarangService.tabelBarang(kata, sort, page, size)
    }

    @GetMapping("/{id}")
    fun cariIdBarang (@PathVariable id: String): ResponseEntity<DataBarang> =
        ResponseEntity.ok(dataBarangService.cariIdBarang(id))

    @PostMapping
    fun simpanDataBarang(@Valid @RequestBody dataBarang: DataBarang): ResponseEntity<Any> =
        try {
            val simpanDataBarang = dataBarangService.simpanDataBarang(dataBarang)
            ResponseEntity.status(201).body(simpanDataBarang)
        } catch (e: IllegalArgumentException) {
            ResponseEntity.badRequest().body(mapOf("message" to e.message))
        } catch (e: NoSuchElementException) {
            ResponseEntity.status(404).body(mapOf("message" to e.message))
        }

    @PutMapping("/{id}")
    fun ubahDataBarang(@PathVariable id: String, @Valid @RequestBody dataBarang: DataBarang): ResponseEntity<Any> =
    try {
        val updateDataBarang = dataBarangService.updateDataBarang(id, dataBarang)
        ResponseEntity.status(201).body(updateDataBarang)
    } catch (e: IllegalArgumentException) {
        ResponseEntity.badRequest().body(mapOf("message" to e.message))
    } catch (e: NoSuchElementException) {
        ResponseEntity.status(404).body(mapOf("message" to e.message))
    }

    @DeleteMapping("/{id}")
    fun hapusDataBarang(@PathVariable id: String): ResponseEntity<Any> {
        return try {
            dataBarangService.hapusDataBarang(id)
            ResponseEntity.ok(mapOf("Data Barang" to "Data berhasil dihapus.."))
        } catch (e: RuntimeException) {
            ResponseEntity.status(400).body(mapOf("error" to e.message))
        }
    }

    // RIWAYAT STOK
    @GetMapping("/riwayat-stok")
    fun semuaRiwayat(): ResponseEntity<List<RiwayatStokResponse>> =
        ResponseEntity.ok(dataBarangService.semuaRiwayat())

    @GetMapping("/riwayat-stok/terakhir")
    fun semuaRiwayatTerakhir(): ResponseEntity<List<RiwayatStokResponse>> =
        ResponseEntity.ok(dataBarangService.semuaRiwayatTerakhir())

    @GetMapping("/riwayat-stok/{id}")
    fun daftarRiwayatBarang(@PathVariable id:String): ResponseEntity<List<RiwayatStokResponse>> =
        ResponseEntity.ok(dataBarangService.riwayatBarang(id))

    @GetMapping("/riwayat-stok/data-tabel")
    fun tabelRiwayat(
        @RequestParam(required = false) awal: Long?,
        @RequestParam(required = false) akhir: Long?,
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): TabelRiwayatPageResponse {
        return riwayatService.tabelRiwayat(awal, akhir, kata, sort, page, size)
    }

}