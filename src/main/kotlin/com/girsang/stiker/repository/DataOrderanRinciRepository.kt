package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelOrderRinciResponse
import com.girsang.stiker.model.dto.response.TabelRekapStikerOrderResponse
import com.girsang.stiker.model.dto.response.TabelRekapUmkmOrderResponse
import com.girsang.stiker.model.dto.response.download.orderan.RekapStikerResponse
import com.girsang.stiker.model.dto.response.download.orderan.RekapUmkmResponse
import com.girsang.stiker.model.entity.DataOrderanRinci
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataOrderanRinciRepository: JpaRepository<DataOrderanRinci, String> {

    @EntityGraph(attributePaths = [
        "dataOrderan", "dataOrderan.dataPengguna", "dataOrderan.dataUMKM",
        "dataStiker", "dataStiker.dataUmkm", "dataStiker.dataBarang", "dataStiker.layoutCetak"
    ])
    override fun findAll(): List<DataOrderanRinci>

    @EntityGraph(attributePaths = [
        "dataStiker", "dataStiker.dataUmkm", "dataStiker.dataBarang", "dataStiker.layoutCetak"
    ])
    fun findByDataOrderanId(idOrder: String): List<DataOrderanRinci>

    @Query("""
        SELECT r
        FROM DataOrderanRinci r
        JOIN FETCH r.dataOrderan o
        JOIN FETCH o.dataPengguna
        JOIN FETCH o.dataUMKM
        JOIN FETCH r.dataStiker
        WHERE
        (:awal IS NULL OR o.tanggal >= :awal)
        AND
        (:akhir IS NULL OR o.tanggal <= :akhir)
        ORDER BY o.tanggal DESC
        """)
    fun findAllFilter(
        awal: Long?,
        akhir: Long?
    ): List<DataOrderanRinci>

    @Query("""
        SELECT new com.girsang.stiker.model.dto.response.download.orderan.RekapUmkmResponse(
            r.dataOrderan.dataUMKM.id,
            r.dataOrderan.dataUMKM.namaUsaha,
            SUM(r.jumlah)
        )
        FROM DataOrderanRinci r
        WHERE
            (:awal IS NULL OR r.dataOrderan.tanggal >= :awal)
        AND 
            (:akhir IS NULL OR r.dataOrderan.tanggal <= :akhir)
        GROUP BY
            r.dataOrderan.dataUMKM.id,
            r.dataOrderan.dataUMKM.namaUsaha
        ORDER BY
            r.dataOrderan.dataUMKM.namaUsaha
        """)
    fun rekapUmkm(
        awal: Long?,
        akhir: Long?
    ): List<RekapUmkmResponse>

    @Query("""
        SELECT new com.girsang.stiker.model.dto.response.download.orderan.RekapStikerResponse(
            r.dataStiker.id,
            r.dataStiker.dataUmkm.namaUsaha,
            r.dataStiker.kodeStiker,
            r.dataStiker.namaStiker,
            r.dataStiker.panjang,
            r.dataStiker.lebar,
            SUM(r.jumlah)
        )
        FROM DataOrderanRinci r
        WHERE
            (:awal IS NULL OR r.dataOrderan.tanggal >= :awal)
        AND
            (:akhir IS NULL OR r.dataOrderan.tanggal <= :akhir)
        GROUP BY
            r.dataStiker.id,
            r.dataStiker.dataUmkm.namaUsaha,
            r.dataStiker.kodeStiker,
            r.dataStiker.namaStiker,
            r.dataStiker.panjang,
            r.dataStiker.lebar
        ORDER BY
            LOWER(r.dataStiker.dataUmkm.namaUsaha),
            LOWER(r.dataStiker.namaStiker)
    """)
    fun rekapStiker(
        awal: Long?,
        akhir: Long?
    ): List<RekapStikerResponse>

    @Query("""
        SELECT r FROM DataOrderanRinci r
        JOIN FETCH r.dataStiker
        WHERE r.dataOrderan.id = :orderanId
    """)
    fun findByOrderanId(orderanId: String): List<DataOrderanRinci>

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelOrderRinciResponse(
                r.id, o.tanggal, o.faktur, u.namaUsaha, s.namaAnycut, s.namaStiker,
                s.panjang, s.lebar, r.jumlah
            )
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:orderId IS NULL OR o.id = :orderId)
                AND (:stikerId IS NULL OR s.id = :stikerId)
                AND (:umkmId IS NULL OR u.id = :umkmId)
                AND (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                    OR LOWER(o.faktur) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(s.namaAnycut) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR CAST(s.panjang AS string) LIKE CONCAT('%', :kata, '%')
                    OR CAST(s.lebar AS string) LIKE CONCAT('%', :kata, '%')
                    OR CAST(r.jumlah AS string) LIKE CONCAT('%', :kata, '%'))
        """,
        countQuery = """
            SELECT COUNT(r)
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:orderId IS NULL OR o.id = :orderId)
                AND (:stikerId IS NULL OR s.id = :stikerId)
                AND (:umkmId IS NULL OR u.id = :umkmId)
                AND (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                    OR LOWER(o.faktur) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(s.namaAnycut) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR CAST(s.panjang AS string) LIKE CONCAT('%', :kata, '%')
                    OR CAST(s.lebar AS string) LIKE CONCAT('%', :kata, '%')
                    OR CAST(r.jumlah AS string) LIKE CONCAT('%', :kata, '%'))
        """
    )
    fun tabelOrderRinci(
        orderId: String?,
        stikerId: String?,
        umkmId: String?,
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelOrderRinciResponse>

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelRekapUmkmOrderResponse(
                u.id, u.namaUsaha, SUM(r.jumlah)
            )
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                   OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
            GROUP BY u.id, u.namaUsaha
        """,
        countQuery = """
            SELECT COUNT(DISTINCT u.id)
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                   OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun tabelRekapOrderUmkm(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelRekapUmkmOrderResponse>

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelRekapStikerOrderResponse(
                s.id, s.namaAnycut, u.namaUsaha, s.namaStiker, SUM(r.jumlah)
            )
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                   OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
            GROUP BY s.id, s.namaStiker
        """,
        countQuery = """
            SELECT COUNT(DISTINCT s.id)
            FROM DataOrderanRinci r
            JOIN r.dataOrderan o
            JOIN r.dataStiker s
            JOIN s.dataUmkm u
            WHERE (:awal IS NULL OR o.tanggal >= :awal)
                AND (:akhir IS NULL OR o.tanggal <= :akhir)
                AND (:kata IS NULL
                   OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                    OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun tabelRekapOrderStiker(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelRekapStikerOrderResponse>

    @Query("""
    SELECT COALESCE(SUM(r.jumlah), 0L)
     FROM DataOrderanRinci r
        JOIN r.dataOrderan o
        JOIN r.dataStiker s
        JOIN s.dataUmkm u
        WHERE (:orderId IS NULL OR o.id = :orderId)
            AND (:stikerId IS NULL OR s.id = :stikerId)
            AND (:umkmId IS NULL OR u.id = :umkmId)
            AND (:awal IS NULL OR o.tanggal >= :awal)
            AND (:akhir IS NULL OR o.tanggal <= :akhir)
            AND (:kata IS NULL
                OR LOWER(o.faktur) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(s.namaAnycut) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR CAST(s.panjang AS string) LIKE CONCAT('%', :kata, '%')
                OR CAST(s.lebar AS string) LIKE CONCAT('%', :kata, '%')
                OR CAST(r.jumlah AS string) LIKE CONCAT('%', :kata, '%'))
    """)
    fun totalCetakRinci(
        orderId: String?,
        stikerId: String?,
        umkmId: String?,
        awal: Long?,
        akhir: Long?,
        kata: String?
    ): Long

    @Query("""
    SELECT COALESCE(SUM(r.jumlah), 0L)
    FROM DataOrderanRinci r
        JOIN r.dataOrderan o
        JOIN r.dataStiker s
        JOIN s.dataUmkm u
        WHERE (:awal IS NULL OR o.tanggal >= :awal)
            AND (:akhir IS NULL OR o.tanggal <= :akhir)
            AND (:kata IS NULL
               OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
    """)
    fun totalCetakUmkm(
        awal: Long?,
        akhir: Long?,
        kata: String?
    ): Long

    @Query("""
    SELECT COALESCE(SUM(r.jumlah), 0L)
    FROM DataOrderanRinci r
        JOIN r.dataOrderan o
        JOIN r.dataStiker s
        JOIN s.dataUmkm u
        WHERE (:awal IS NULL OR o.tanggal >= :awal)
            AND (:akhir IS NULL OR o.tanggal <= :akhir)
            AND (:kata IS NULL
               OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%')))
    """)
    fun totalCetakStiker(
        awal: Long?,
        akhir: Long?,
        kata: String?
    ): Long
}
