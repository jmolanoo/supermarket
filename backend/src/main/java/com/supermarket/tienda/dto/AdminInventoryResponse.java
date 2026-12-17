package com.supermarket.tienda.dto;

import java.util.List;

public record AdminInventoryResponse(
        List<AdminVariantDto> todos,
        List<AdminVariantDto> porAgotarse,
        List<AdminVariantDto> agotados,
        List<CategoryDto> categories,
        List<AdminProductOptionDto> products,
        List<AdminSupplierSummaryDto> suppliers
) {
}
