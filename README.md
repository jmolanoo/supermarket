<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-brand-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-brand-light.png">
    <img src="./docs/assets/hero-brand-light.png" alt="Supermarket — Tu supermercado digital de principio a fin" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19_%2B_Vite-166534?style=for-the-badge&logo=react&logoColor=bfecac" alt="React 19"/>
  <img src="https://img.shields.io/badge/Spring_Boot-3.5.6-1f4d2a?style=for-the-badge&logo=springboot&logoColor=bfecac" alt="Spring Boot 3.5"/>
  <img src="https://img.shields.io/badge/Java-21-14331b?style=for-the-badge&logo=openjdk&logoColor=bfecac" alt="Java 21"/>
  <img src="https://img.shields.io/badge/MySQL-8.0-1f4d2a?style=for-the-badge&logo=mysql&logoColor=bfecac" alt="MySQL 8"/>
  <img src="https://img.shields.io/badge/Docker-Compose-166534?style=for-the-badge&logo=docker&logoColor=bfecac" alt="Docker"/>
  <img src="https://img.shields.io/badge/Pagos-Wompi_Colombia-229947?style=for-the-badge" alt="Wompi Colombia"/>
  <a href="https://github.com/jmolanoo/supermarket/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/jmolanoo/supermarket/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status"/></a>
  <a href="https://github.com/jmolanoo/supermarket/actions/workflows/ci.yml"><img src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/jmolanoo/supermarket/badges/coverage.json&style=for-the-badge" alt="Cobertura"/></a>
</p>

<p align="center">
  <strong>Supermarket</strong> es una plataforma web de comercio electrónico pensada para ofrecer la experiencia completa de un supermercado moderno: un catálogo real de <strong>476 productos</strong> organizados por pasillos, búsqueda instantánea, ofertas destacadas, carrito persistente, pagos con <strong>Wompi Colombia</strong> o efectivo y un <strong>panel administrativo analítico</strong> listo para operar desde el primer minuto.
</p>

---

## Demo en Acción

<p align="center">
  <img src="./docs/assets/demo-preview.gif" alt="Recorrido completo de Supermarket en vivo" width="100%">
</p>

<p align="center">
  <a href="./docs/demo-flujo-supermarket.mp4"><strong>▶ Ver recorrido completo en HD (MP4 · 80 s)</strong></a>
  <br>
  <sub>Inicio de sesión · Carrusel promocional · Pasillos por categoría · Productos en oferta · Búsqueda en vivo · Detalle con variantes · Carrito y compra</sub>
</p>

---

## Funcionalidades Insignia

<table>
  <tr>
    <td width="50%" valign="top">
      <p align="left">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/logo-google-dark.png">
          <source media="(prefers-color-scheme: light)" srcset="./docs/assets/logo-google-light.png">
          <img src="./docs/assets/logo-google-light.png" alt="Google OAuth 2.0" height="46">
        </picture>
      </p>
      <h3>Inicio de Sesión con Google (OAuth 2.0)</h3>
      <ul>
        <li><strong>Acceso y registro en 1 clic:</strong> botón oficial de <em>Google Identity Services</em> en login y registro.</li>
        <li><strong>Verificación segura:</strong> validación criptográfica de tokens <code>RS256</code> (JWKS) directamente en el backend.</li>
        <li><strong>Alta automática:</strong> creación instantánea del perfil de cliente y coexistencia con registro por correo + código <strong>OTP</strong>.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <p align="left">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/logo-wompi-dark.png">
          <source media="(prefers-color-scheme: light)" srcset="./docs/assets/logo-wompi-light.png">
          <img src="./docs/assets/logo-wompi-light.png" alt="Wompi Colombia" height="46">
        </picture>
      </p>
      <h3>Pagos en Línea con Wompi Colombia</h3>
      <ul>
        <li><strong>Checkout embebido oficial:</strong> integración directa del widget de Wompi y redirección verificada tras el pago.</li>
        <li><strong>Integridad y webhooks:</strong> firma criptográfica <code>SHA-256</code> y confirmación automática de pedidos en tiempo real.</li>
        <li><strong>Control de inventario:</strong> liberación automática de stock ante pagos rechazados o anulados, más opción en <strong>Efectivo</strong>.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🛒 Experiencia de Compra &amp; Catálogo Real</h3>
      <ul>
        <li><strong>Catálogo completo:</strong> <code>476</code> productos reales en <code>7</code> categorías (Bebidas, Carnes, Despensa, Farmacia, Limpieza, Papelería y Snacks).</li>
        <li><strong>Búsqueda en vivo:</strong> barra superior con previsualización instantánea mientras escribes y filtros por categoría o precio.</li>
        <li><strong>Ofertas, variantes y carrito:</strong> carrusel promocional, selector de tamaños/presentaciones y control rápido desde cada tarjeta.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📊 Panel Administrativo Analítico</h3>
      <ul>
        <li><strong>Dashboard ejecutivo:</strong> KPIs en tiempo real, gráfica de ventas de los últimos 30 días y ventas por categoría.</li>
        <li><strong>Métodos de pago y Top 10:</strong> distribución Wompi vs. Efectivo y ranking de productos más vendidos.</li>
        <li><strong>Operación integral:</strong> gestión de pedidos, inventario con alertas de stock bajo, ofertas, usuarios y <strong>Proveedores</strong>.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Galería Visual de la Aplicación

<p align="center">
  <img src="./docs/assets/screen-home.png" alt="Pantalla principal de Supermarket" width="100%">
  <br>
  <sub><strong>Página de Inicio</strong> — Navegación con búsqueda en tiempo real, acceso rápido al carrito y carrusel promocional 16:9.</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/assets/screen-categories.png" alt="Categorías de Supermarket" width="100%">
      <br>
      <sub><strong>Explora por Pasillo</strong> — Tarjetas visuales por categoría con productos reales.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/assets/screen-product-detail.png" alt="Detalle de producto y variantes" width="100%">
      <br>
      <sub><strong>Detalle de Producto</strong> — Variantes por tamaño, precio en oferta, stock y productos similares.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/assets/screen-cart.png" alt="Carrito de compras" width="100%">
      <br>
      <sub><strong>Carrito de Compras</strong> — Selección de ítems, ajuste de cantidades y checkout en Wompi o Efectivo.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/assets/screen-admin.png" alt="Panel administrativo de Supermarket" width="100%">
      <br>
      <sub><strong>Panel Administrativo</strong> — Métricas en vivo, gráficos de ventas, métodos de pago y Top 10 productos.</sub>
    </td>
  </tr>
</table>

---

## Tecnologías Principales

| Capa | Stack |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router, Bootstrap 5, Axios |
| **Backend** | Java 21, Spring Boot 3.5.6, Spring Security, Spring Data JPA |
| **Base de Datos** | MySQL 8.0 con carga automática de catálogo y datos de prueba |
| **Pagos y Auth** | Wompi Colombia (Checkout + Webhooks), Google OAuth 2.0, SMTP OTP |
| **Despliegue** | Docker Compose (`frontend` Nginx, `backend` API, `mysql`, `mail`) |

---

## Pruebas y Cobertura

La plataforma cuenta con **20 pruebas automatizadas** en el backend ejecutadas en cada `push` mediante **GitHub Actions** sobre perfil aislado `test` (H2 en modo MySQL) con reporte de cobertura generado por **JaCoCo**:

| Capa | Cantidad | Herramientas y alcance |
| :--- | :--- | :--- |
| **Backend (API & Seguridad)** | **20 pruebas** (`6` archivos) | `JUnit 5` + `Spring Boot Test` + `Spring Security Test` (catálogo, carrito, autenticación OTP, Google OAuth, webhooks Wompi y flujo de compra) |
| **Cobertura & Frontend** | Reporte `JaCoCo` + `Vite Build` | Cobertura de líneas en `backend/target/site/jacoco/index.html` y validación de compilación SPA en cada `push` |

```bash
# Ejecutar las 20 pruebas JUnit y generar el reporte HTML de JaCoCo
cd backend
./mvnw test

# Verificar build de producción del frontend
cd frontend
npm run build
```

---

## Arranque Rápido con Docker

Levanta toda la plataforma (tienda, API, base de datos y webmail de pruebas para códigos OTP) en 3 comandos:

```bash
git clone https://github.com/jmolanoo/supermarket.git
cd supermarket
cp .env.example .env
docker compose up --build
```

Una vez iniciados los contenedores, abre en tu navegador:

- **Tienda y Panel Admin:** http://localhost:5173
- **API REST:** http://localhost:8080
- **Webmail OTP (correos de registro/recuperación):** http://localhost:8025

### Cuentas de Prueba Precargadas

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@mail.com` | `admin123` |
| **Cliente** | `pepe@mail.com` | `pepe123` |

<details>
<summary><strong>Configuración opcional (.env) y ejecución local sin Docker</strong></summary>

<br>

#### 1. Variables opcionales en `.env`
Todas las integraciones se configuran en `.env` (excluido de Git):
- **Google OAuth 2.0:** asigna tu Client ID en `GOOGLE_CLIENT_ID` (con `GOOGLE_AUTH_ENABLED=true`).
- **Wompi Colombia:** completa `WOMPI_PUBLIC_KEY`, `WOMPI_PRIVATE_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET`.
- **SMTP externo:** por defecto usa el webmail local en `:8025`; para SMTP externo en Docker ajusta `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH=true`, `MAIL_SMTP_STARTTLS=true` y `DOCKER_MAIL_HOST`.

#### 2. Ejecución local sin Docker
1. **MySQL 8:** asegúrate de tener una base de datos llamada `tienda` en `127.0.0.1:3306`.
2. **Servidor de correo OTP local:**
   ```bash
   python3 dev-mail-server.py
   ```
3. **Backend Spring Boot:**
   ```bash
   ./backend/mvnw -f backend/pom.xml spring-boot:run
   ```
4. **Frontend React:**
   ```bash
   npm --prefix frontend install
   npm --prefix frontend run dev
   ```

</details>
