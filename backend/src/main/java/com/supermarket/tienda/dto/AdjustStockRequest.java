package com.supermarket.tienda.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record AdjustStockRequest(
        @NotBlank(message = "La acción es obligatoria.")
        String action,

        @Min(value = 1, message = "La cantidad debe ser mayor o igual a 1.")
        int amount
) {
}
