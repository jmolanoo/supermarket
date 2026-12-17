package com.supermarket.tienda.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CheckoutRequest(
        @NotEmpty(message = "Debes seleccionar al menos un producto.")
        List<Long> selectedItems,

        @NotBlank(message = "La dirección de entrega es obligatoria.")
        String address,

        @NotBlank(message = "El método de pago es obligatorio.")
        String paymentMethod
) {
}
