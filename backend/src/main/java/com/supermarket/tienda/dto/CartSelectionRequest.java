package com.supermarket.tienda.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CartSelectionRequest(
        @NotEmpty(message = "Debes seleccionar al menos un producto.")
        List<Long> selectedItems
) {
}
