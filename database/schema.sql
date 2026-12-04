drop database dansa_db;

CREATE DATABASE IF NOT EXISTS dansa_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dansa_db;

CREATE TABLE IF NOT EXISTS categorias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion VARCHAR(255) DEFAULT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS productos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  categoria_id INT UNSIGNED NOT NULL,
  sku VARCHAR(50) NOT NULL UNIQUE,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT DEFAULT NULL,
  precio DECIMAL(10, 2) NOT NULL,
  stock_preventa INT UNSIGNED NOT NULL DEFAULT 0,
  imagen_url VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_productos_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clientes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  telefono VARCHAR(25) DEFAULT NULL,
  direccion VARCHAR(255) DEFAULT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedidos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT UNSIGNED NOT NULL,
  folio VARCHAR(40) NOT NULL UNIQUE,
  estado ENUM('pendiente', 'confirmado', 'preparacion', 'entregado', 'cancelado')
    NOT NULL DEFAULT 'pendiente',
  total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  notas VARCHAR(255) DEFAULT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pedidos_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT UNSIGNED NOT NULL,
  producto_id INT UNSIGNED NOT NULL,
  cantidad INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_detalle_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_detalle_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

INSERT INTO categorias (nombre, descripcion) VALUES
  ('Ropa', 'Prendas de temporada en preventa'),
  ('Accesorios', 'Complementos y artículos variados')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO categorias (nombre, descripcion) VALUES
  ('Ropa', 'Prendas de temporada en preventa'),
  ('Accesorios', 'Complementos y artículos variados')
AS nueva
ON DUPLICATE KEY UPDATE nombre = nueva.nombre;

INSERT INTO productos (categoria_id, sku, nombre, descripcion, precio, stock_preventa)
SELECT c.id, 'DAN-001', 'Playera Básica Preventa', 'Algodón peinado edición preventa', 299.00, 50
FROM categorias c WHERE c.nombre = 'Ropa'
ON DUPLICATE KEY UPDATE nombre = productos.nombre;

INSERT INTO productos (categoria_id, sku, nombre, descripcion, precio, stock_preventa)
SELECT c.id, 'DAN-002', 'Gorra Clásica DANSA', 'Ajustable con bordado frontal', 249.00, 35
FROM categorias c WHERE c.nombre = 'Accesorios'
ON DUPLICATE KEY UPDATE nombre = productos.nombre;

INSERT INTO clientes (nombre, correo, telefono, direccion) VALUES
  ('Cliente de Prueba', 'prueba@dansa.local', '5500000000', 'Av. Principal 123')
AS nuevo
ON DUPLICATE KEY UPDATE nombre = nuevo.nombre;