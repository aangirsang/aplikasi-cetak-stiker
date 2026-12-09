package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelRiwayatResponse
import com.girsang.stiker.model.entity.DataRiwayatStok
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataRiwayatStokRepository: JpaRepository<DataRiwayatStok, String> {
    fun findByDataBarangId(barangId: String): List<DataRiwayatStok>
    fun findAllByOrderByTanggalDesc(): List<DataRiwayatStok>
    fun findByReferensiIdAndDataBarangId(
        referensiId: String,
        barangId: String
    ): DataRiwayatStok?

    fun findByDataBarangIdOrderByTanggalAsc(
        barangId: String
    ): List<DataRiwayatStok>

    @Query(
        value = """
        SELECT new com.girsang.stiker.model.dto.response.TabelRiwayatResponse(
            r.id, r.tanggal, b.namaBarang, CAST(r.jenis AS string),
            r.saldoAwal, r.perubahan, r.saldoAkhir
        )
        FROM DataRiwayatStok r
        LEFT JOIN r.dataBarang b
        WHERE (:awal IS NULL OR r.tanggal >= :awal)
          AND (:akhir IS NULL OR r.tanggal <= :akhir)
          AND (:kata IS NULL
                OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(CAST(r.jenis AS string)) LIKE LOWER(CONCAT('%', :kata, '%')))
    """,
        countQuery = """
        SELECT COUNT(r)
        FROM DataRiwayatStok r
        LEFT JOIN r.dataBarang b
        WHERE (:awal IS NULL OR r.tanggal >= :awal)
          AND (:akhir IS NULL OR r.tanggal <= :akhir)
          AND (:kata IS NULL
                OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(CAST(r.jenis AS string)) LIKE LOWER(CONCAT('%', :kata, '%')))
    """
    )
    fun findTabelRiwayat(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelRiwayatResponse>
}