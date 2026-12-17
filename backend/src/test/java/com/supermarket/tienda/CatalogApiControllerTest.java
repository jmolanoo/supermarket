package com.supermarket.tienda;

import com.supermarket.tienda.models.Category;
import com.supermarket.tienda.models.Product;
import com.supermarket.tienda.repositories.CategoryRepository;
import com.supermarket.tienda.repositories.ProductRepository;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CatalogApiControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Test
    void catalogProductsAndOffersArePaginatedWithVariantInfo() throws Exception {
        mockMvc.perform(get("/api/v1/catalog/products").param("page", "0").param("size", "9"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(9))
                .andExpect(jsonPath("$.items.length()").value(9))
                .andExpect(jsonPath("$.totalElements").value(Matchers.greaterThanOrEqualTo(420)))
                .andExpect(jsonPath("$.items[0].defaultVariantId").isNumber())
                .andExpect(jsonPath("$.items[0].defaultVariantStock").isNumber())
                .andExpect(jsonPath("$.hasNext").value(true));

        mockMvc.perform(get("/api/v1/catalog/offers").param("page", "0").param("size", "9"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(9))
                .andExpect(jsonPath("$.items[0].stock").isNumber());
    }

    @Test
    void categoriesProductDetailAndSearchReturnExpectedPayloads() throws Exception {
        mockMvc.perform(get("/api/v1/catalog/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7));

        mockMvc.perform(get("/api/v1/catalog/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.variants.length()").value(2));

        mockMvc.perform(get("/api/v1/catalog/search").param("q", "coca"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rawQuery").value("coca"))
                .andExpect(jsonPath("$.items.length()").value(Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.items[0].defaultVariantId").isNumber());
    }

    @Test
    @Transactional(readOnly = true)
    void seededCatalogMeetsCategoryMinimumsAndHasNoPlaceholders() {
        List<Category> categories = categoryRepository.findAll();
        List<Product> products = productRepository.findAll();

        assertThat(categories).hasSize(7);
        assertThat(products.size()).isGreaterThanOrEqualTo(420);

        Map<String, Long> countByCategory = products.stream()
                .collect(Collectors.groupingBy(p -> p.getCategory().getName(), Collectors.counting()));
        for (Category cat : categories) {
            assertThat(countByCategory.getOrDefault(cat.getName(), 0L))
                    .as("Categoría %s debe tener >= 60 productos", cat.getName())
                    .isGreaterThanOrEqualTo(60L);
        }

        assertThat(products).allSatisfy(p -> {
            assertThat(p.getImage()).isNotBlank();
            assertThat(p.getImage()).doesNotContain("/images/placeholders/");
        });
    }

    @Test
    void homeSectionsCategoryPaginationAndOffersSearchReturnExpectedPayloads() throws Exception {
        Long firstCategoryId = categoryRepository.findAllByOrderByNameAsc().get(0).getId();

        mockMvc.perform(get("/api/v1/catalog/home-sections"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.offers.length()").value(18))
                .andExpect(jsonPath("$.totalOffers").value(Matchers.greaterThanOrEqualTo(80)))
                .andExpect(jsonPath("$.categorySections.length()").value(7))
                .andExpect(jsonPath("$.categorySections[0].totalProducts").value(Matchers.greaterThanOrEqualTo(60)))
                .andExpect(jsonPath("$.categorySections[0].featuredItems.length()").value(Matchers.greaterThanOrEqualTo(3)))
                .andExpect(jsonPath("$.categorySections[0].products.items.length()").value(6));

        mockMvc.perform(get("/api/v1/catalog/categories/" + firstCategoryId + "/products")
                        .param("page", "1")
                        .param("size", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(6))
                .andExpect(jsonPath("$.items.length()").value(6));

        mockMvc.perform(get("/api/v1/catalog/search").param("categoria", "ofertas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heading").value("Productos en Oferta"))
                .andExpect(jsonPath("$.onlyOffers").value(true))
                .andExpect(jsonPath("$.items.length()").value(Matchers.greaterThanOrEqualTo(80)))
                .andExpect(jsonPath("$.items[0].offerPrice").isNumber());
    }
}
