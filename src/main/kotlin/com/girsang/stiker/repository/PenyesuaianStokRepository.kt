package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelPenggunaResponse
import com.girsang.stiker.model.dto.response.TabelPenyesuaianStokResponse
import com.girsang.stiker.model.entity.DataPenyesuaianStok
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface PenyesuaianStokRepository: JpaRepository<DataPenyesuaianStok, String> {
    @Query("""
        SELECT p
        FROM DataPenyesuaianStok p
        WHERE 
            (:awal IS NULL OR p.tanggal >= :awal)
        AND
            (:akhir IS NULL OR p.tanggal <= :akhir)
        ORDER BY p.tanggal DESC
    """)
    fun downloadPenyesuaianStok(
        awal: Long?,
        akhir: Long?,
    ): List<DataPenyesuaianStok>

    @Query(
        value = """
        SELECT new com.girsang.stiker.model.dto.response.TabelPenyesuaianStokResponse(
            p.id, p.tanggal, u.namaPengguna, b.namaBarang,
            p.stokSistem, p.stokFisik, p.selisih
        )
        FROM DataPenyesuaianStok p
        LEFT JOIN p.dataPengguna u
        LEFT JOIN p.dataBarang b
        WHERE (:awal IS NULL OR p.tanggal >= :awal)
          AND (:akhir IS NULL OR p.tanggal <= :akhir)
          AND (:kata IS NULL
                OR LOWER(u.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
    """,
        countQuery = """
        SELECT COUNT(p)
        FROM DataPenyesuaianStok p
        LEFT JOIN p.dataPengguna u
        LEFT JOIN p.dataBarang b
        WHERE (:awal IS NULL OR p.tanggal >= :awal)
          AND (:akhir IS NULL OR p.tanggal <= :akhir)
          AND (:kata IS NULL
                OR LOWER(u.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
    """
    )
    fun findTabelPenyesuaianStok(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelPenyesuaianStokResponse>
}