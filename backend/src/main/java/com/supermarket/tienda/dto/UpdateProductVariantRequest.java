package com.supermarket.tienda.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProductVariantRequest {

    @NotBlank(message = "El nombre del producto es obligatorio.")
    private String name;

    private String image;

    @NotBlank(message = "El tamaño es obligatorio.")
    private String size;

    @NotNull(message = "El precio es obligatorio.")
    @DecimalMin(value = "0.01", message = "El precio debe ser mayor a 0.")
    private BigDecimal price;

    @DecimalMin(value = "0.01", message = "El precio de oferta debe ser mayor a 0.")
    private BigDecimal offerPrice;

    @NotNull(message = "El stock es obligatorio.")
    @Min(value = 0, message = "El stock no puede ser negativo.")
    private Integer stock;

    @NotNull(message = "La categoría es obligatoria.")
    private Long categoryId;

    private Long supplierId;
}
