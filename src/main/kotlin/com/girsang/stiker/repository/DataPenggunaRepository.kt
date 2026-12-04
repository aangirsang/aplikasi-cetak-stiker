package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.TabelPenggunaResponse
import com.girsang.stiker.model.entity.DataPengguna
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataPenggunaRepository: JpaRepository<DataPengguna, String> {
    fun findByNamaPengguna(namaPengguna: String): DataPengguna?
    fun existsByNamaPengguna(namaPengguna: String): Boolean
    fun existsByNamaPenggunaAndIdNot(namaPengguna: String, id: String): Boolean

    @Query(
        value = """
        SELECT new com.girsang.stiker.model.dto.response.TabelPenggunaResponse(
            p.id, p.namaLengkap, p.namaPengguna, p.dataLevel.level, p.status
        )
        FROM DataPengguna p
        WHERE (:kata IS NULL
                OR LOWER(p.namaLengkap) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(p.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(p.dataLevel.level) LIKE LOWER(CONCAT('%', :kata, '%')))
    """,
        countQuery = """
        SELECT COUNT(p)
        FROM DataPengguna p
        WHERE (:kata IS NULL
                OR LOWER(p.namaLengkap) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(p.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%'))
                OR LOWER(p.dataLevel.level) LIKE LOWER(CONCAT('%', :kata, '%')))
    """
    )
    fun findTabelPengguna(
        kata: String?,
        pageable: Pageable
    ): Page<TabelPenggunaResponse>
}