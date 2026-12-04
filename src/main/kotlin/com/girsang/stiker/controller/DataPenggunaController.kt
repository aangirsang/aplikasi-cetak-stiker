package com.girsang.stiker.controller


import com.girsang.stiker.model.dto.request.DataPenggunaRequest
import com.girsang.stiker.model.dto.request.GantiPasswordRequest
import com.girsang.stiker.model.dto.request.UbahProfilRequest
import com.girsang.stiker.model.dto.response.DataPenggunaResponse
import com.girsang.stiker.model.dto.response.TabelPenggunaPageResponse
import com.girsang.stiker.service.master.DataPenggunaService
import jakarta.servlet.http.HttpSession
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/data-pengguna")
class DataPenggunaController(private val service: DataPenggunaService) {

    @GetMapping
    fun semuaPengguna(): ResponseEntity<List<DataPenggunaResponse>>{
    return ResponseEntity.ok(service.semuaPengguna())
    }

    @GetMapping("/data-tabel")
    fun tabelDataPengguna(
        @RequestParam(required = false) kata: String?,
        @RequestParam(required = false) sort: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): TabelPenggunaPageResponse {
        return service.tabelDataPengguna(kata, sort, page, size)
    }

    @GetMapping("/{id}")
    fun cariID(@PathVariable id: String): ResponseEntity<DataPenggunaResponse> =
        ResponseEntity.ok(service.cariID(id))

    @PostMapping("/login")
    fun login(
        @RequestParam username: String,
        @RequestParam password: String,
        session: HttpSession
    ): ResponseEntity<Any> {

        val pengguna =
            service.login(
                username,
                password
            )
                ?: return ResponseEntity
                    .badRequest()
                    .body("Username atau password salah")

        session.setAttribute(
            "LOGIN_USER",
            pengguna
        )

        return ResponseEntity.ok(
            mapOf(
                "success" to true,
                "nama" to pengguna.namaLengkap
            )
        )
    }

    @PostMapping
    fun simpan(
        @Valid
        @RequestBody
        request: DataPenggunaRequest
    ): ResponseEntity<Any> {

        return try {
            val save = service.simpan(request)
            ResponseEntity.ok(save)

        } catch (e: IllegalArgumentException) {
            ResponseEntity.status(400)
                .body(mapOf("message" to e.message))
        }
    }

    @PutMapping("/{id}")
    fun update(
        @PathVariable id: String,
        @Valid @RequestBody request: DataPenggunaRequest
    ): ResponseEntity<Any> {

        return try {
            val update = service.update(id, request)
            ResponseEntity.ok(update)

        } catch (_: NoSuchElementException) {
            ResponseEntity.status(404)
                .body(mapOf("message" to "Pengguna tidak ditemukan"))

        } catch (e: IllegalArgumentException) {
            ResponseEntity.status(400)
                .body(mapOf("message" to e.message))
        }
    }

    @DeleteMapping("/{id}")
    fun hapus(@PathVariable id: String): ResponseEntity<Any> {
        return try {
            service.hapus(id)
            ResponseEntity.ok(mapOf("message" to "Data pengguna Berhasil Dihapus"))
        } catch (e: RuntimeException) {
            ResponseEntity.status(400).body(mapOf("error" to e.message))
        }
    }

    @PostMapping("/auth/ganti-password")
    fun gantiPassword(
        authentication: Authentication,
        @RequestBody request: GantiPasswordRequest
    ): ResponseEntity<Unit> {
        val username = authentication.name
        service.gantiPassword(username, request.passwordLama, request.passwordBaru)
        return ResponseEntity.ok().build()
    }

    @PutMapping("/auth/profil")
    fun ubahProfil(
        authentication: Authentication,
        @RequestBody request: UbahProfilRequest
    ): ResponseEntity<Unit> {
        service.ubahProfil(authentication.name, request)
        return ResponseEntity.ok().build()
    }

    @GetMapping("/ping")
    fun ping(): ResponseEntity<Map<String, String>>{
    return ResponseEntity.ok(mapOf("Status Server " to "Terhubung"))
    }
}