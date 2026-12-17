package com.supermarket.tienda.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SupplierRequest {

    @NotBlank(message = "El nombre del proveedor es obligatorio.")
    @Size(max = 150, message = "El nombre no puede superar 150 caracteres.")
    private String name;

    @NotBlank(message = "El NIT es obligatorio.")
    @Size(max = 40, message = "El NIT no puede superar 40 caracteres.")
    private String nit;

    @NotBlank(message = "El nombre de contacto es obligatorio.")
    @Size(max = 120, message = "El contacto no puede superar 120 caracteres.")
    private String contactName;

    @NotBlank(message = "El teléfono es obligatorio.")
    @Size(max = 40, message = "El teléfono no puede superar 40 caracteres.")
    private String phone;

    @NotBlank(message = "El correo electrónico es obligatorio.")
    @Email(message = "Ingresa un correo electrónico válido.")
    private String email;

    @NotBlank(message = "La ciudad es obligatoria.")
    @Size(max = 80, message = "La ciudad no puede superar 80 caracteres.")
    private String city;

    @Size(max = 220, message = "La dirección no puede superar 220 caracteres.")
    private String address;

    @Size(max = 80, message = "La especialidad no puede superar 80 caracteres.")
    private String categoryFocus;

    @NotNull(message = "El tiempo de entrega es obligatorio.")
    @Min(value = 1, message = "El tiempo de entrega debe ser al menos 1 día.")
    @Max(value = 60, message = "El tiempo de entrega no puede superar 60 días.")
    private Integer deliveryDays = 2;

    private boolean active = true;

    @Size(max = 500, message = "Las notas no pueden superar 500 caracteres.")
    private String notes;
}
