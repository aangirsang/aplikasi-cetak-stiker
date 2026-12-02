package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.NewTabelPembelianRinciResponse
import com.girsang.stiker.model.dto.response.TabelRekapPembelianRinciResponse
import com.girsang.stiker.model.entity.DataPembelianRinci
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataPembelianRinciRepository: JpaRepository<DataPembelianRinci, String> {
    @Query("""
        SELECT  p
        FROM DataPembelianRinci p
        WHERE 
            (:awal IS NULL OR p.dataPembelian.tanggal >= :awal)
        AND
            (:akhir IS NULL OR p.dataPembelian.tanggal <= :akhir)
        ORDER BY
            p.dataPembelian.tanggal DESC
        
    """)
    fun downloadPembelianRinci(
        awal: Long?,
        akhir: Long?
    ): List<DataPembelianRinci>

    @Query("""
        SELECT r FROM DataPembelianRinci r
        JOIN FETCH  r.dataBarang
        WHERE r.dataPembelian.id = :pembelianId
    """)
    fun findByPembelianId(pembelianId: String): List<DataPembelianRinci>


    @Query("""
        SELECT new com.girsang.stiker.model.dto.response.NewTabelPembelianRinciResponse(
            r.id, r.dataPembelian.tanggal, r.dataBarang.namaBarang, r.harga, r.jumlah, r.total
        )
        FROM DataPembelianRinci r
        WHERE (:awal IS NULL OR r.dataPembelian.tanggal >= :awal)
          AND (:akhir IS NULL OR r.dataPembelian.tanggal <= :akhir)
          AND (:kata IS NULL 
                 OR LOWER(r.dataBarang.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
            ORDER BY r.dataPembelian.tanggal DESC, r.id DESC
        """,
        countQuery = """
            SELECT COUNT(r)
            FROM DataPembelianRinci r
             WHERE (:awal IS NULL OR r.dataPembelian.tanggal >= :awal)
               AND (:akhir IS NULL OR r.dataPembelian.tanggal <= :akhir)
               AND (:kata IS NULL 
                     OR LOWER(r.dataBarang.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """)
    fun findNewTabelPembelianRinci(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<NewTabelPembelianRinciResponse>

    @Query("""
        SELECT new com.girsang.stiker.model.dto.response.TabelRekapPembelianRinciResponse(
            b.namaBarang, SUM(r.jumlah)
        )
        FROM DataPembelianRinci r
        JOIN r.dataBarang b
        JOIN r.dataPembelian p
        WHERE (:awal IS NULL OR p.tanggal >= :awal)
          AND (:akhir IS NULL OR p.tanggal <= :akhir)
          AND (:kata IS NULL
               OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        GROUP BY b.id, b.namaBarang
        ORDER BY b.namaBarang ASC
        """,
        countQuery = """
            SELECT COUNT(DISTINCT b.id)
            FROM DataPembelianRinci r
            JOIN r.dataBarang b
            JOIN r.dataPembelian p
            WHERE (:awal IS NULL OR p.tanggal >= :awal)
              AND (:akhir IS NULL OR p.tanggal <= :akhir)
              AND (:kata IS NULL
                   OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """)
    fun findRekapPembelianRinci(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelRekapPembelianRinciResponse>
}