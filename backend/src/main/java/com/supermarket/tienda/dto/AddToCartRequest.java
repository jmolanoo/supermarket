package com.supermarket.tienda.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record AddToCartRequest(
        @NotNull(message = "La variante del producto es obligatoria.")
        Long variantId,

        @Min(value = 1, message = "La cantidad mínima es 1.")
        @Max(value = 999, message = "La cantidad máxima permitida es 999.")
        int quantity
) {
}
