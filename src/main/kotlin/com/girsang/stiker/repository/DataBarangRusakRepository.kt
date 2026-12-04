package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelBarangRusakResponse
import com.girsang.stiker.model.entity.DataBarangRusak
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository

@Repository
interface DataBarangRusakRepository : JpaRepository<DataBarangRusak, String> {
    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelBarangRusakResponse(
                r.id, r.tanggal, p.namaPengguna, b.namaBarang, r.jumlah
            )
            FROM DataBarangRusak r
            LEFT JOIN r.dataPengguna p
            LEFT JOIN r.dataBarang b
            WHERE (:awal IS NULL OR r.tanggal >= :awal)
              AND (:akhir IS NULL OR r.tanggal <= :akhir)
              AND (:kata IS NULL
                    OR LOWER(p.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """,
        countQuery = """
            SELECT COUNT(r)
            FROM DataBarangRusak r
            LEFT JOIN r.dataPengguna p
            LEFT JOIN r.dataBarang b
            WHERE (:awal IS NULL OR r.tanggal >= :awal)
              AND (:akhir IS NULL OR r.tanggal <= :akhir)
              AND (:kata IS NULL
                    OR LOWER(p.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun findTabelBarangRusaks(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelBarangRusakResponse>
}