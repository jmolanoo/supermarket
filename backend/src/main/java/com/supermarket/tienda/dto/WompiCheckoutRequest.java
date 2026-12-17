package com.supermarket.tienda.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record WompiCheckoutRequest(
        @NotEmpty(message = "Debes seleccionar al menos un producto.")
        List<Long> selectedItems,

        @NotBlank(message = "La dirección de entrega es obligatoria.")
        String address
) {
}
