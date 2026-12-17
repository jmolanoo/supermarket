package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.PendingRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PendingRegistrationRepository extends JpaRepository<PendingRegistration, Long> {
    Optional<PendingRegistration> findByEmailIgnoreCase(String email);

    void deleteByEmailIgnoreCase(String email);
}
