package com.girsang.stiker.service.persediaan

import com.girsang.stiker.config.JenisRiwayatStok
import com.girsang.stiker.model.dto.response.PageInfo
import com.girsang.stiker.model.dto.response.TabelRiwayatPageResponse
import com.girsang.stiker.model.entity.DataPengguna
import com.girsang.stiker.model.entity.DataRiwayatStok
import com.girsang.stiker.repository.DataBarangRepository
import com.girsang.stiker.repository.DataRiwayatStokRepository
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class StokService(

    private val repoBarang: DataBarangRepository,
    private val repoRiwayat: DataRiwayatStokRepository

) {

    @Transactional(readOnly = true)
    fun tabelRiwayat(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        sortParam: String?,          // baru
        page: Int,
        size: Int
    ): TabelRiwayatPageResponse {
        val sort = buatSort(
            sortParam,
            SORT_RIWAYAT,
            Sort.by(Sort.Direction.DESC, "tanggal")
                .and(Sort.by(Sort.Direction.DESC, "id"))
        )
        val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, 100), sort)
        val kataBersih = kata?.trim()?.ifBlank { null }

        val hasil = repoRiwayat.findTabelRiwayat(awal, akhir, kataBersih, pageable)

        return TabelRiwayatPageResponse(
            content = hasil.content,
            page = PageInfo(hasil.size, hasil.number, hasil.totalElements, hasil.totalPages)
        )
    }

    @Transactional
    fun tambahStok(
        barangId: String,
        jumlah: Long,
        jenis: JenisRiwayatStok,
        referensiId: String,
        pengguna: DataPengguna,
        keterangan: String? = null
    ) {

        val barang = repoBarang.findById(barangId)
            .orElseThrow { IllegalArgumentException("Barang tidak ditemukan") }

        barang.stokBarang += jumlah

        repoRiwayat.save(
            DataRiwayatStok(
                dataBarang = barang,
                tanggal = System.currentTimeMillis(),
                jenis = jenis,
                referensiId = referensiId,
                perubahan = jumlah,
                saldoAwal = 0,
                saldoAkhir = 0,
                dataPengguna = pengguna,
                keterangan = keterangan
            )
        )

        hitungUlangSaldo(barang.id)
    }

    @Transactional
    fun kurangiStok(
        barangId: String,
        jumlah: Long,
        jenis: JenisRiwayatStok,
        referensiId: String,
        pengguna: DataPengguna,
        keterangan: String? = null
    ) {

        val barang = repoBarang.findById(barangId)
            .orElseThrow { IllegalArgumentException("Barang tidak ditemukan") }

        if (barang.stokBarang < jumlah) {
            throw IllegalArgumentException(
                "Stok ${barang.namaBarang} tidak mencukupi. " +
                        "Stok tersedia ${barang.stokBarang}, diminta $jumlah."
            )
        }

        barang.stokBarang -= jumlah

        repoRiwayat.save(
            DataRiwayatStok(
                dataBarang = barang,
                tanggal = System.currentTimeMillis(),
                jenis = jenis,
                referensiId = referensiId,
                perubahan = -jumlah,
                saldoAwal = 0,
                saldoAkhir = 0,
                dataPengguna = pengguna,
                keterangan = keterangan
            )
        )

        hitungUlangSaldo(barang.id)
    }

    @Transactional
    fun ubahStok(
        referensiId: String,
        barangId: String,
        jumlahBaru: Long,
        pengguna: DataPengguna,
        keterangan: String? = null
    ) {

        val riwayat = repoRiwayat.findByReferensiIdAndDataBarangId(
            referensiId,
            barangId
        ) ?: throw IllegalArgumentException("Riwayat tidak ditemukan")

        val barang = riwayat.dataBarang

        // Batalkan pengaruh lama
        barang.stokBarang -= riwayat.perubahan

        // Terapkan pengaruh baru
        barang.stokBarang += jumlahBaru

        riwayat.perubahan = jumlahBaru
        // tanggal TIDAK direset - tetap pakai tanggal transaksi asli
        riwayat.dataPengguna = pengguna
        riwayat.keterangan = keterangan

        repoRiwayat.save(riwayat)

        hitungUlangSaldo(barang.id)
    }

    @Transactional
    fun hapusStok(
        referensiId: String,
        barangId: String
    ) {

        val riwayat = repoRiwayat.findByReferensiIdAndDataBarangId(
            referensiId,
            barangId
        ) ?: throw IllegalArgumentException("Riwayat tidak ditemukan")

        val barang = riwayat.dataBarang

        barang.stokBarang -= riwayat.perubahan

        repoRiwayat.delete(riwayat)

        hitungUlangSaldo(barang.id)
    }

    @Transactional
    fun hitungUlangSaldo(barangId: String) {

        val daftar = repoRiwayat
            .findByDataBarangIdOrderByTanggalAsc(barangId)

        var saldo = 0L

        daftar.forEach {

            it.saldoAwal = saldo

            saldo += it.perubahan

            it.saldoAkhir = saldo

        }

        repoRiwayat.saveAll(daftar)
    }

    private fun buatSort(param: String?, peta: Map<String, String>, default: Sort): Sort {
        val bagian = (param ?: "").split(",")
        val path = peta[bagian.getOrNull(0)] ?: return default
        val arah = if (bagian.getOrNull(1).equals("desc", true)) Sort.Direction.DESC else Sort.Direction.ASC
        return Sort.by(arah, path).and(Sort.by(Sort.Direction.DESC, "id"))
    }

    private val SORT_RIWAYAT = mapOf(
        "tanggal"       to "tanggal",
        "namaBarang"      to "dataBarang.namaBarang",
        "jenis"      to "jenis",
        "saldoAwal"      to "saldoAwal",
        "perubahan"      to "perubahan",
        "saldoAkhir"      to "saldoAkhir",
    )

}