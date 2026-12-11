package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelStikerResponse
import com.girsang.stiker.model.entity.DataStiker
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository

@Repository
interface DataStikerRepository: JpaRepository <DataStiker, String> {

    @EntityGraph(attributePaths = ["dataUmkm", "dataBarang", "layoutCetak"])
    override fun findAll(): List<DataStiker>

    fun existsByNamaAnycutIgnoreCase(namaAnycut: String): Boolean
    fun existsByNamaAnycutIgnoreCaseAndIdNot(namaAnycut: String, id: String): Boolean

    fun findByDataUmkmId(umkmId: String): List<DataStiker>

    @Query("""
        SELECT s
        FROM DataStiker s
        WHERE (:namaStiker IS NULL OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :namaStiker, '%')))
        AND (:namaUsaha IS NULL OR LOWER(s.dataUmkm.namaUsaha) LIKE LOWER(CONCAT('%', :namaUsaha, '%')))
        """)
    fun cariStiker(
        @Param("namaStiker") namaStiker: String?,
        @Param("namaUsaha") namaUsaha: String?
    ): List<DataStiker>

    @Query("""
    SELECT s FROM DataStiker s 
    WHERE s.dataUmkm.namaUsaha = :nama 
      AND SUBSTRING(s.kodeStiker, LENGTH(s.kodeStiker) - 3, 2) = :tahun 
    ORDER BY s.kodeStiker DESC
    """)
    fun findLastKodeByUmkmAndYear(
        @Param("nama") nama: String,
        @Param("tahun") tahun: String
    ): List<DataStiker>

    @Query("SELECT s FROM DataStiker s WHERE s.dataUmkm.id = :umkmId AND s.status = true ORDER BY s.namaStiker ASC")
    fun findByUmkmIdAndStatusTrue(@Param("umkmId") umkmId: String): List<DataStiker>

    @Query(
        value = """
        SELECT new com.girsang.stiker.model.dto.response.TabelStikerResponse(
            s.id, s.namaAnycut, u.namaUsaha, s.namaStiker,
            s.panjang, s.lebar, s.status, s.pathGambar1
        )
        FROM DataStiker s
        JOIN s.dataUmkm u
        WHERE (:umkmId IS NULL OR u.id = :umkmId)
          AND (:status IS NULL OR s.status = :status)
          AND (:kata IS NULL
               OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
               OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%')))
    """,
        countQuery = """
        SELECT COUNT(s)
        FROM DataStiker s
        JOIN s.dataUmkm u
        WHERE (:umkmId IS NULL OR u.id = :umkmId)
          AND (:status IS NULL OR s.status = :status)
          AND (:kata IS NULL
               OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
               OR LOWER(s.namaStiker) LIKE LOWER(CONCAT('%', :kata, '%'))
               OR CAST(s.panjang AS string) LIKE CONCAT('%', :kata, '%')
               OR CAST(s.lebar AS string) LIKE CONCAT('%', :kata, '%'))
    """
    )
    fun findTabelStiker(
        umkmId: String?,
        status: Boolean?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelStikerResponse>
}