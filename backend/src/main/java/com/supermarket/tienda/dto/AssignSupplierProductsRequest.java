package com.supermarket.tienda.dto;

import java.util.List;

public record AssignSupplierProductsRequest(
        List<Long> productIds
) {
}
