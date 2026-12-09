package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelBarangResponse
import com.girsang.stiker.model.entity.DataBarang
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataBarangRepository: JpaRepository<DataBarang, String> {
    fun existsByNamaBarangIgnoreCase(namaBarang: String): Boolean
    fun existsByNamaBarangIgnoreCaseAndIdNot (namaBarang: String, id: String): Boolean

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelBarangResponse(
                b.id, b.namaBarang, b.stokBarang
            )
            FROM DataBarang b
            WHERE (:kata IS NULL
                    OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """,
        countQuery = """
            SELECT COUNT(b)
            FROM DataBarang b
            WHERE (:kata IS NULL
                    OR LOWER(b.namaBarang) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun findTabelBarang(
        kata: String?,
        pageable: Pageable
    ): Page<TabelBarangResponse>
}