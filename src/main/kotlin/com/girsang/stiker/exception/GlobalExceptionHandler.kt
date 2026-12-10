package com.girsang.stiker.exception

import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.server.ResponseStatusException

@RestControllerAdvice
class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleValidasi(ex: MethodArgumentNotValidException): ResponseEntity<Map<String, String?>> {
        val message = ex.bindingResult.fieldErrors
            .mapNotNull { it.defaultMessage }
            .joinToString(", ")
            .ifBlank { "Input tidak valid" }

        return ResponseEntity.badRequest()
            .body(mapOf("message" to message))
    }

    @ExceptionHandler(IllegalArgumentException::class)
    fun handleIllegalArgument(ex: IllegalArgumentException): ResponseEntity<Map<String, String?>> {
        return ResponseEntity.badRequest()
            .body(mapOf("message" to ex.message))
    }

    @ExceptionHandler(NoSuchElementException::class)
    fun handleNotFound(ex: NoSuchElementException): ResponseEntity<Map<String, String?>> {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(mapOf("message" to ex.message))
    }

    @ExceptionHandler(ResponseStatusException::class)
    fun handleResponseStatus(ex: ResponseStatusException): ResponseEntity<Map<String, String?>> {
        return ResponseEntity.status(ex.statusCode)
            .body(mapOf("message" to ex.reason))
    }
}