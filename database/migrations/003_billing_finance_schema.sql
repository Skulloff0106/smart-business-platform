-- Migration 003: Billing, Sales Returns and Financial Management

CREATE TABLE IF NOT EXISTS customers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    customer_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    address TEXT DEFAULT NULL,
    gst_number VARCHAR(15) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_customers_business_id_id (business_id, id),
    INDEX idx_customers_business_name (business_id, customer_name),
    CONSTRAINT fk_customers_business
        FOREIGN KEY (business_id)
        REFERENCES businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS invoices (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    customer_id BIGINT UNSIGNED DEFAULT NULL,
    invoice_number VARCHAR(50) NOT NULL,
    invoice_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    taxable_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    amount_paid DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    status ENUM('UNPAID', 'PARTIALLY_PAID', 'PAID', 'VOID')
        NOT NULL DEFAULT 'UNPAID',
    notes TEXT DEFAULT NULL,
    created_by BIGINT UNSIGNED DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_invoices_business_number (business_id, invoice_number),
    UNIQUE KEY uq_invoices_business_id_id (business_id, id),
    CONSTRAINT chk_invoice_subtotal CHECK (subtotal >= 0),
    CONSTRAINT chk_invoice_discount CHECK (discount_amount >= 0),
    CONSTRAINT chk_invoice_taxable CHECK (taxable_amount >= 0),
    CONSTRAINT chk_invoice_total CHECK (total_amount >= 0),
    CONSTRAINT chk_invoice_paid CHECK (amount_paid >= 0),
    CONSTRAINT fk_invoices_business
        FOREIGN KEY (business_id)
        REFERENCES businesses(id) ON DELETE CASCADE,
    CONSTRAINT fk_invoices_customer
        FOREIGN KEY (business_id, customer_id)
        REFERENCES customers(business_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_invoices_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_invoices_business_date (business_id, invoice_date),
    INDEX idx_invoices_business_status (business_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS invoice_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    invoice_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    sku VARCHAR(64) NOT NULL,
    quantity BIGINT UNSIGNED NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    taxable_amount DECIMAL(14,2) NOT NULL,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    line_total DECIMAL(14,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_invoice_items_business_id_id (business_id, id),
    CONSTRAINT chk_invoice_item_quantity CHECK (quantity > 0),
    CONSTRAINT chk_invoice_item_price CHECK (unit_price >= 0),
    CONSTRAINT chk_invoice_item_unit_cost CHECK (unit_cost >= 0),
    CONSTRAINT chk_invoice_item_discount CHECK (discount_amount >= 0),
    CONSTRAINT chk_invoice_item_gst CHECK (gst_rate >= 0 AND gst_rate <= 100),
    CONSTRAINT fk_invoice_items_invoice
        FOREIGN KEY (business_id, invoice_id)
        REFERENCES invoices(business_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_invoice_items_product
        FOREIGN KEY (business_id, product_id)
        REFERENCES products(business_id, id) ON DELETE RESTRICT,
    INDEX idx_invoice_items_invoice (business_id, invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS invoice_payments (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    invoice_id BIGINT UNSIGNED NOT NULL,
    payment_method ENUM(
        'CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'OTHER'
    ) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    reference VARCHAR(255) DEFAULT NULL,
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_invoice_payment_amount CHECK (amount > 0),
    CONSTRAINT fk_invoice_payments_invoice
        FOREIGN KEY (business_id, invoice_id)
        REFERENCES invoices(business_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_invoice_payments_user
        FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_invoice_payments_business_date (business_id, payment_date),
    INDEX idx_invoice_payments_invoice (business_id, invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sales_returns (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    invoice_id BIGINT UNSIGNED NOT NULL,
    return_number VARCHAR(50) NOT NULL,
    reason VARCHAR(255) DEFAULT NULL,
    refund_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    return_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_returns_business_number (business_id, return_number),
    UNIQUE KEY uq_returns_business_id_id (business_id, id),
    CONSTRAINT chk_return_refund CHECK (refund_amount >= 0),
    CONSTRAINT fk_returns_invoice
        FOREIGN KEY (business_id, invoice_id)
        REFERENCES invoices(business_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_returns_user
        FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_returns_business_date (business_id, return_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sales_return_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    return_id BIGINT UNSIGNED NOT NULL,
    invoice_item_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    quantity BIGINT UNSIGNED NOT NULL,
    refund_amount DECIMAL(14,2) NOT NULL,
    restock BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_return_item_quantity CHECK (quantity > 0),
    CONSTRAINT chk_return_item_refund CHECK (refund_amount >= 0),
    CONSTRAINT fk_return_items_return
        FOREIGN KEY (business_id, return_id)
        REFERENCES sales_returns(business_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_return_items_invoice_item
        FOREIGN KEY (business_id, invoice_item_id)
        REFERENCES invoice_items(business_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_return_items_product
        FOREIGN KEY (business_id, product_id)
        REFERENCES products(business_id, id) ON DELETE RESTRICT,
    INDEX idx_return_items_return (business_id, return_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS expenses (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    expense_date DATE NOT NULL,
    payment_method ENUM(
        'CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'OTHER'
    ) NOT NULL DEFAULT 'CASH',
    reference VARCHAR(255) DEFAULT NULL,
    created_by BIGINT UNSIGNED DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_expense_amount CHECK (amount > 0),
    CONSTRAINT fk_expenses_business
        FOREIGN KEY (business_id)
        REFERENCES businesses(id) ON DELETE CASCADE,
    CONSTRAINT fk_expenses_user
        FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_expenses_business_date (business_id, expense_date),
    INDEX idx_expenses_business_category (business_id, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
