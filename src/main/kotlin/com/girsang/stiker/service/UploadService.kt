package com.girsang.stiker.service

import com.girsang.stiker.config.AppPathProvider
import com.girsang.stiker.model.dto.response.UploadResponse
import org.springframework.stereotype.Service
import org.springframework.web.multipart.MultipartFile
import java.io.File
import java.util.UUID

@Service
class UploadService(
    private val pathProvider: AppPathProvider
) {

    private val allowedTifExt = setOf("tif", "tiff", "webp")
    private val allowedCdrExt = setOf("cdr")

    fun uploadGambar(files: List<MultipartFile>): List<UploadResponse> {
        require(files.size == 1) { "Harus mengunggah tepat satu file" }

        val folder = ensureDir(pathProvider.uploadImageDir())

        return files.map { file ->
            require(!file.isEmpty) { "File kosong" }
            require(isWebp(file)) { "Hanya file WebP yang diizinkan" }

            val fileName = "${UUID.randomUUID()}.webp"
            file.transferTo(File(folder, fileName))

            UploadResponse(
                namaFile = fileName,
                path = pathProvider.uploadImageUrl(fileName)
            )
        }
    }

    fun uploadTif(files: List<MultipartFile>): List<UploadResponse> {
        require(files.isNotEmpty()) { "Tidak ada file yang diunggah" }

        // TIF dan preview WebP disimpan di folder yang sama (sesuai AppPathProvider)
        val folder = ensureDir(pathProvider.uploadTifDir())

        return files.map { file ->
            require(!file.isEmpty) { "File kosong" }

            val dest = safeDestination(folder, file.originalFilename)
            require(dest.extension.lowercase() in allowedTifExt) { "Ekstensi tidak diizinkan" }

            file.transferTo(dest)

            UploadResponse(
                namaFile = dest.name,
                path = pathProvider.uploadTifUrl(dest.name)
            )
        }
    }

    // ---------------------------------------------------------------
    // Helper
    // ---------------------------------------------------------------

    private fun ensureDir(dir: File): File {
        val f = dir.canonicalFile
        if (!f.exists() && !f.mkdirs()) {
            throw IllegalStateException("Gagal membuat folder: $f")
        }
        return f
    }

    /** Buang bagian direktori dari nama dari client dan pastikan tujuan tetap di dalam folder. */
    private fun safeDestination(folder: File, rawName: String?): File {
        val name = (rawName ?: "")
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .trim()

        require(name.isNotEmpty() && name != "." && name != "..") { "Nama file tidak valid" }

        val dest = File(folder, name).canonicalFile
        require(dest.parentFile == folder) { "Nama file tidak valid" }
        return dest
    }

    private fun isWebp(file: MultipartFile): Boolean {
        val header = file.inputStream.use { it.readNBytes(12) }
        return header.size == 12 &&
                String(header, 0, 4, Charsets.US_ASCII) == "RIFF" &&
                String(header, 8, 4, Charsets.US_ASCII) == "WEBP"
    }
}