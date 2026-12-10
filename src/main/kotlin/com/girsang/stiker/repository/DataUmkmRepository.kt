package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelUmkmResponse
import com.girsang.stiker.model.dto.response.TabelUmkmRincianResponse
import com.girsang.stiker.model.entity.DataStiker
import com.girsang.stiker.model.entity.DataUmkm
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository

@Repository
interface DataUmkmRepository: JpaRepository<DataUmkm, String> {
    fun existsByEmail(email: String): Boolean
    fun existsByNoKtp(noKTP: String): Boolean

    @Query("""
        SELECT U
        FROM DataUmkm U
        WHERE (:namaPemilikUmkm IS NULL OR LOWER(U.namaPemilik) LIKE LOWER(CONCAT('%', :namaPemilikUmkm, '%')))
        AND (:namaUmkm IS NULL OR LOWER(U.namaUsaha) LIKE LOWER(CONCAT('%', :namaUmkm, '%')))
        AND (:alamat IS NULL OR LOWER(U.alamat) LIKE LOWER(CONCAT('%', :alamat, '%')))
    """)
    fun cariUMKM(
        @Param("namaPemilikUmkm") namaPemilikUMKM: String?,
        @Param("namaUmkm") namaUMKM: String?,
        @Param("alamat") alamat: String?
    ): List<DataUmkm>

    @Query(
        value = """
    SELECT new com.girsang.stiker.model.dto.response.TabelUmkmResponse(
                u.id, u.namaUsaha, u.namaPemilik, u.noTelpon, k.kategori, u.status
            )
    FROM DataUmkm u
    LEFT JOIN u.dataKategori k
    WHERE u.status = true
      AND EXISTS (
          SELECT 1
          FROM DataStiker s
          WHERE s.dataUmkm = u
      )
      AND (:kata IS NULL
                OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.namaPemilik) LIKE LOWER(CONCAT('%', :kata, '%')))
    """,
        countQuery = """
            SELECT COUNT(u)
            FROM DataUmkm u
            LEFT JOIN u.dataKategori k
            WHERE u.status = true
              AND EXISTS (
                  SELECT 1
                  FROM DataStiker s
                  WHERE s.dataUmkm = u
              )
              AND (:kata IS NULL
                        OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                        OR LOWER(u.namaPemilik) LIKE LOWER(CONCAT('%', :kata, '%')))
        """)
    fun findUmkmWithStiker(
        kata: String?,
        pageable: Pageable
    ): Page<TabelUmkmResponse>

    fun findAllByStatusTrue(): List<DataUmkm>

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelUmkmResponse(
                u.id, u.namaUsaha, u.namaPemilik, u.noTelpon, k.kategori, u.status
            )
            FROM DataUmkm u
            LEFT JOIN u.dataKategori k
            WHERE (:kata IS NULL
                OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.namaPemilik) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.noTelpon) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.alamat) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.email) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.instagram) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.facebook) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.tiktok) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(k.kategori) LIKE LOWER(CONCAT('%', :kata, '%')))
        """,
        countQuery = """
            SELECT COUNT(u)
            FROM DataUmkm u
            LEFT JOIN u.dataKategori k
            WHERE (:kata IS NULL
                OR LOWER(u.namaUsaha) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.namaPemilik) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(u.noTelpon) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(k.kategori) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun findTabelUmkm(
        kata: String?,
        pageable: Pageable
    ): Page<TabelUmkmResponse>

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelUmkmRincianResponse(
                u.email, u.facebook, u.instagram, u.tiktok, u.alamat, u.tglRegistrasi
            )
            FROM DataUmkm u
            WHERE u.id = :umkmId
        """
    )
    fun findTabelUmkmRincian(umkmId: String): TabelUmkmRincianResponse

}