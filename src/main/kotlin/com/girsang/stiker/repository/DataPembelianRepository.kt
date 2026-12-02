package com.girsang.stiker.repository

import com.girsang.stiker.model.dto.response.NewTabelPembelianRinciResponse
import com.girsang.stiker.model.dto.response.TabelPembelianResponse
import com.girsang.stiker.model.entity.DataPembelian
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface DataPembelianRepository: JpaRepository<DataPembelian, String> {

    @Query(
        value = """
            SELECT new com.girsang.stiker.model.dto.response.TabelPembelianResponse(
            p.id, p.tanggal, p.dataPengguna.namaPengguna, p.subtotal
            )
            FROM DataPembelian p
            WHERE (:awal IS NULL OR p.tanggal >= :awal)
              AND (:akhir IS NULL OR p.tanggal <= :akhir)
              AND (:kata IS NULL 
                    OR LOWER(p.dataPengguna.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%')))
            ORDER BY p.tanggal DESC, p.id DESC
        """,
        countQuery = """
            SELECT COUNT(p)
            FROM DataPembelian p
            WHERE (:awal IS NULL OR p.tanggal >= :awal)
              AND (:akhir IS NULL OR p.tanggal <= :akhir)
              AND (:kata IS NULL 
                    OR LOWER(p.dataPengguna.namaPengguna) LIKE LOWER(CONCAT('%', :kata, '%')))
        """
    )
    fun findTabelPembelian(
        awal: Long?,
        akhir: Long?,
        kata: String?,
        pageable: Pageable
    ): Page<TabelPembelianResponse>

}