-- MySQL dump 10.13  Distrib 8.4.13, for Linux (x86_64)
--
-- Host: localhost    Database: smart_business
-- ------------------------------------------------------
-- Server version	8.4.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `attendance`
--

DROP TABLE IF EXISTS `attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `attendance_date` date NOT NULL,
  `status` enum('PRESENT','ABSENT','LATE','ON_LEAVE') NOT NULL DEFAULT 'PRESENT',
  `check_in` datetime DEFAULT NULL,
  `check_out` datetime DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `marked_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_attendance_business_user_date` (`business_id`,`user_id`,`attendance_date`),
  KEY `idx_attendance_business_date` (`business_id`,`attendance_date`),
  KEY `fk_attendance_user` (`user_id`),
  KEY `fk_attendance_marker` (`marked_by`),
  CONSTRAINT `fk_attendance_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_attendance_marker` FOREIGN KEY (`marked_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_attendance_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance`
--

LOCK TABLES `attendance` WRITE;
/*!40000 ALTER TABLE `attendance` DISABLE KEYS */;
INSERT INTO `attendance` VALUES (1,4,10,'2026-12-22','PRESENT','2026-12-22 12:36:08','2026-12-22 12:36:10',NULL,10,'2026-12-22 12:19:54','2026-12-22 12:36:10'),(3,5,11,'2026-12-27','PRESENT','2026-12-27 13:48:27','2026-12-27 13:48:28',NULL,11,'2026-12-27 13:43:37','2026-12-27 13:48:28'),(4,5,30,'2026-12-27','PRESENT',NULL,NULL,NULL,11,'2026-12-27 13:48:08','2026-12-27 13:48:08'),(6,5,31,'2026-12-27','PRESENT',NULL,NULL,NULL,11,'2026-12-27 13:48:13','2026-12-27 13:48:13'),(7,5,32,'2026-12-27','PRESENT',NULL,NULL,NULL,11,'2026-12-27 13:48:15','2026-12-27 13:48:15'),(8,5,25,'2026-12-27','PRESENT',NULL,NULL,NULL,11,'2026-12-27 13:48:16','2026-12-27 13:48:16'),(9,5,13,'2026-12-27','ABSENT',NULL,NULL,NULL,11,'2026-12-27 13:48:24','2026-12-27 13:48:24');
/*!40000 ALTER TABLE `attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `business_users`
--

DROP TABLE IF EXISTS `business_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `business_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `role` enum('Owner','Manager','Employee') NOT NULL DEFAULT 'Employee',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_business_user` (`business_id`,`user_id`),
  KEY `user_id` (`user_id`),
  KEY `idx_business_role` (`business_id`,`role`),
  CONSTRAINT `business_users_ibfk_1` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `business_users_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `business_users`
--

LOCK TABLES `business_users` WRITE;
/*!40000 ALTER TABLE `business_users` DISABLE KEYS */;
INSERT INTO `business_users` VALUES (1,1,7,'Owner','2026-12-21 13:45:02'),(2,2,8,'Owner','2026-12-21 13:54:11'),(3,3,9,'Owner','2026-12-21 14:00:00'),(4,4,10,'Owner','2026-12-21 14:10:06'),(5,5,11,'Owner','2026-12-23 14:37:12'),(6,5,12,'Manager','2026-12-27 13:46:00'),(7,5,13,'Employee','2026-12-27 13:46:01'),(8,5,14,'Employee','2026-12-27 13:46:01'),(9,5,15,'Employee','2026-12-27 13:46:01'),(10,5,16,'Employee','2026-12-27 13:46:01'),(11,5,17,'Manager','2026-12-27 13:46:01'),(12,5,18,'Employee','2026-12-27 13:46:02'),(13,5,19,'Employee','2026-12-27 13:46:02'),(14,5,20,'Employee','2026-12-27 13:46:02'),(15,5,21,'Employee','2026-12-27 13:46:02'),(16,5,22,'Manager','2026-12-27 13:46:02'),(17,5,23,'Employee','2026-12-27 13:46:03'),(18,5,24,'Employee','2026-12-27 13:46:03'),(19,5,25,'Employee','2026-12-27 13:46:03'),(20,5,26,'Employee','2026-12-27 13:46:03'),(21,5,27,'Manager','2026-12-27 13:46:03'),(22,5,28,'Employee','2026-12-27 13:46:03'),(23,5,29,'Employee','2026-12-27 13:46:04'),(24,5,30,'Employee','2026-12-27 13:46:04'),(25,5,31,'Employee','2026-12-27 13:46:04'),(26,5,32,'Manager','2026-12-27 13:46:04'),(27,5,33,'Employee','2026-12-27 13:46:04'),(28,5,34,'Employee','2026-12-27 13:46:05'),(29,5,35,'Employee','2026-12-27 13:46:05'),(30,5,36,'Employee','2026-12-27 13:46:05'),(31,5,37,'Manager','2026-12-27 13:46:05'),(32,5,38,'Employee','2026-12-27 13:46:05'),(33,5,39,'Employee','2026-12-27 13:46:06'),(34,5,40,'Employee','2026-12-27 13:46:06'),(35,5,41,'Employee','2026-12-27 13:46:06'),(36,5,42,'Manager','2026-12-27 13:46:06'),(37,5,43,'Employee','2026-12-27 13:46:06'),(38,5,44,'Employee','2026-12-27 13:46:06'),(39,5,45,'Employee','2026-12-27 13:46:07'),(40,5,46,'Employee','2026-12-27 13:46:07'),(41,5,47,'Manager','2026-12-27 13:46:07'),(42,5,48,'Employee','2026-12-27 13:46:07'),(43,5,49,'Employee','2026-12-27 13:46:07'),(44,5,50,'Employee','2026-12-27 13:46:08'),(45,5,51,'Employee','2026-12-27 13:46:08'),(46,5,52,'Manager','2026-12-27 13:46:08'),(47,5,53,'Employee','2026-12-27 13:46:08'),(48,5,54,'Employee','2026-12-27 13:46:08'),(49,5,55,'Employee','2026-12-27 13:46:08'),(50,5,56,'Employee','2026-12-27 13:46:09'),(51,5,57,'Manager','2026-12-27 13:46:09'),(52,5,58,'Employee','2026-12-27 13:46:09'),(53,5,59,'Employee','2026-12-27 13:46:09'),(54,5,60,'Employee','2026-12-27 13:46:09'),(55,5,61,'Employee','2026-12-27 13:46:10');
/*!40000 ALTER TABLE `business_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `businesses`
--

DROP TABLE IF EXISTS `businesses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `businesses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_name` varchar(150) NOT NULL,
  `business_type` varchar(100) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `gst_number` varchar(15) DEFAULT NULL,
  `address` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gst_number` (`gst_number`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `businesses`
--

LOCK TABLES `businesses` WRITE;
/*!40000 ALTER TABLE `businesses` DISABLE KEYS */;
INSERT INTO `businesses` VALUES (1,'Pharmeasy','pharmacy',NULL,NULL,NULL,NULL,'2026-12-21 13:45:02','2026-12-21 13:45:02'),(2,'Manan General Store','retail',NULL,NULL,NULL,NULL,'2026-12-21 13:54:11','2026-12-21 13:54:11'),(3,'!#','retail',NULL,NULL,NULL,NULL,'2026-12-21 14:00:00','2026-12-21 14:00:00'),(4,'12','retail',NULL,NULL,NULL,NULL,'2026-12-21 14:10:06','2026-12-21 14:10:06'),(5,'12','retail',NULL,NULL,NULL,NULL,'2026-12-23 14:37:12','2026-12-23 14:37:12');
/*!40000 ALTER TABLE `businesses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `customer_name` varchar(150) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text,
  `gst_number` varchar(15) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_business_id_id` (`business_id`,`id`),
  KEY `idx_customers_business_name` (`business_id`,`customer_name`),
  CONSTRAINT `fk_customers_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expenses`
--

DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `category` varchar(100) NOT NULL,
  `description` varchar(255) NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `expense_date` date NOT NULL,
  `payment_method` enum('CASH','CARD','UPI','BANK_TRANSFER','OTHER') NOT NULL DEFAULT 'CASH',
  `reference` varchar(255) DEFAULT NULL,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_expenses_user` (`created_by`),
  KEY `idx_expenses_business_date` (`business_id`,`expense_date`),
  KEY `idx_expenses_business_category` (`business_id`,`category`),
  CONSTRAINT `fk_expenses_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_expenses_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_expense_amount` CHECK ((`amount` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expenses`
--

LOCK TABLES `expenses` WRITE;
/*!40000 ALTER TABLE `expenses` DISABLE KEYS */;
INSERT INTO `expenses` VALUES (1,1,'Supplies','Dolo',5000.00,'2026-12-21','CASH',NULL,7,'2026-12-21 13:50:10','2026-12-21 13:50:10');
/*!40000 ALTER TABLE `expenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoice_items`
--

DROP TABLE IF EXISTS `invoice_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoice_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `invoice_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `sku` varchar(64) NOT NULL,
  `quantity` bigint unsigned NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(14,2) NOT NULL,
  `gst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `cgst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `sgst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `igst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(14,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invoice_items_business_id_id` (`business_id`,`id`),
  KEY `fk_invoice_items_product` (`business_id`,`product_id`),
  KEY `idx_invoice_items_invoice` (`business_id`,`invoice_id`),
  CONSTRAINT `fk_invoice_items_invoice` FOREIGN KEY (`business_id`, `invoice_id`) REFERENCES `invoices` (`business_id`, `id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invoice_items_product` FOREIGN KEY (`business_id`, `product_id`) REFERENCES `products` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_invoice_item_discount` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `chk_invoice_item_gst` CHECK (((`gst_rate` >= 0) and (`gst_rate` <= 100))),
  CONSTRAINT `chk_invoice_item_price` CHECK ((`unit_price` >= 0)),
  CONSTRAINT `chk_invoice_item_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_invoice_item_unit_cost` CHECK ((`unit_cost` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoice_items`
--

LOCK TABLES `invoice_items` WRITE;
/*!40000 ALTER TABLE `invoice_items` DISABLE KEYS */;
INSERT INTO `invoice_items` VALUES (1,1,1,1,'Dolo','1000',100,60.00,50.00,0.00,6000.00,18.00,540.00,540.00,0.00,7080.00,'2026-12-21 13:49:50'),(2,5,2,2,'1','100',100,6.00,5.00,0.00,600.00,18.00,54.00,54.00,0.00,708.00,'2026-12-23 14:38:00'),(3,5,3,2,'1','100',1,6.00,5.00,0.00,6.00,18.00,0.54,0.54,0.00,7.08,'2026-12-23 14:38:00'),(4,5,4,41,'Paper Clips','NXR-039',10,490.00,363.00,0.00,4900.00,18.00,441.00,441.00,0.00,5782.00,'2026-12-26 05:43:07'),(5,5,5,40,'Cleaning Spray','NXR-038',1,440.00,326.00,0.00,440.00,18.00,39.60,39.60,0.00,519.20,'2026-12-26 07:04:28'),(6,5,6,40,'Cleaning Spray','NXR-038',1,440.00,326.00,0.00,440.00,18.00,39.60,39.60,0.00,519.20,'2026-12-26 07:04:37');
/*!40000 ALTER TABLE `invoice_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoice_payments`
--

DROP TABLE IF EXISTS `invoice_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoice_payments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `invoice_id` bigint unsigned NOT NULL,
  `payment_method` enum('CASH','CARD','UPI','BANK_TRANSFER','OTHER') NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `payment_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_invoice_payments_user` (`created_by`),
  KEY `idx_invoice_payments_business_date` (`business_id`,`payment_date`),
  KEY `idx_invoice_payments_invoice` (`business_id`,`invoice_id`),
  CONSTRAINT `fk_invoice_payments_invoice` FOREIGN KEY (`business_id`, `invoice_id`) REFERENCES `invoices` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_invoice_payments_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_invoice_payment_amount` CHECK ((`amount` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoice_payments`
--

LOCK TABLES `invoice_payments` WRITE;
/*!40000 ALTER TABLE `invoice_payments` DISABLE KEYS */;
INSERT INTO `invoice_payments` VALUES (1,5,4,'UPI',5782.00,'123456789012','2026-12-26 07:04:06',11,'2026-12-26 07:04:06'),(2,5,3,'CASH',7.08,NULL,'2026-12-26 07:04:13',11,'2026-12-26 07:04:13'),(3,5,2,'CASH',708.00,NULL,'2026-12-26 07:04:17',11,'2026-12-26 07:04:17'),(4,5,5,'CASH',519.20,NULL,'2026-12-26 07:04:32',11,'2026-12-26 07:04:32'),(5,5,6,'CASH',519.20,NULL,'2026-12-26 07:04:43',11,'2026-12-26 07:04:43');
/*!40000 ALTER TABLE `invoice_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `customer_id` bigint unsigned DEFAULT NULL,
  `invoice_number` varchar(50) NOT NULL,
  `invoice_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` date DEFAULT NULL,
  `subtotal` decimal(14,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `taxable_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `cgst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `sgst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `igst_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `amount_paid` decimal(14,2) NOT NULL DEFAULT '0.00',
  `status` enum('UNPAID','PARTIALLY_PAID','PAID','VOID') NOT NULL DEFAULT 'UNPAID',
  `notes` text,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invoices_business_number` (`business_id`,`invoice_number`),
  UNIQUE KEY `uq_invoices_business_id_id` (`business_id`,`id`),
  KEY `fk_invoices_customer` (`business_id`,`customer_id`),
  KEY `fk_invoices_created_by` (`created_by`),
  KEY `idx_invoices_business_date` (`business_id`,`invoice_date`),
  KEY `idx_invoices_business_status` (`business_id`,`status`),
  KEY `idx_invoices_business_due_date` (`business_id`,`due_date`),
  CONSTRAINT `fk_invoices_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invoices_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_invoices_customer` FOREIGN KEY (`business_id`, `customer_id`) REFERENCES `customers` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_invoice_discount` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `chk_invoice_paid` CHECK ((`amount_paid` >= 0)),
  CONSTRAINT `chk_invoice_subtotal` CHECK ((`subtotal` >= 0)),
  CONSTRAINT `chk_invoice_taxable` CHECK ((`taxable_amount` >= 0)),
  CONSTRAINT `chk_invoice_total` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
INSERT INTO `invoices` VALUES (1,1,NULL,'INV-1-20261221134950-8ADAE0','2026-12-21 13:49:50','2027-01-20',6000.00,0.00,6000.00,540.00,540.00,0.00,7080.00,0.00,'UNPAID',NULL,7,'2026-12-21 13:49:50','2026-12-26 07:03:14'),(2,5,NULL,'INV-5-20261223143800-95BD6F','2026-12-23 14:38:00','2027-01-22',600.00,0.00,600.00,54.00,54.00,0.00,708.00,708.00,'PAID',NULL,11,'2026-12-23 14:38:00','2026-12-26 07:04:17'),(3,5,NULL,'INV-5-20261223143800-0F8737','2026-12-23 14:38:00','2027-01-22',6.00,0.00,6.00,0.54,0.54,0.00,7.08,7.08,'PAID',NULL,11,'2026-12-23 14:38:00','2026-12-26 07:04:13'),(4,5,NULL,'INV-5-20261226054307-4F2412','2026-12-26 05:43:07','2027-01-25',4900.00,0.00,4900.00,441.00,441.00,0.00,5782.00,5782.00,'PAID',NULL,11,'2026-12-26 05:43:07','2026-12-26 07:04:06'),(5,5,NULL,'INV-5-20261226070428-A9258F','2026-12-26 07:04:28','2027-01-25',440.00,0.00,440.00,39.60,39.60,0.00,519.20,519.20,'PAID',NULL,11,'2026-12-26 07:04:28','2026-12-26 07:04:32'),(6,5,NULL,'INV-5-20261226070437-306590','2026-12-26 07:04:37','2027-01-25',440.00,0.00,440.00,39.60,39.60,0.00,519.20,519.20,'PAID',NULL,11,'2026-12-26 07:04:37','2026-12-26 07:04:43');
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `personal_access_tokens`
--

DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `idx_token_user` (`user_id`),
  KEY `idx_token_expiry` (`expires_at`),
  CONSTRAINT `personal_access_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `personal_access_tokens`
--

LOCK TABLES `personal_access_tokens` WRITE;
/*!40000 ALTER TABLE `personal_access_tokens` DISABLE KEYS */;
INSERT INTO `personal_access_tokens` VALUES (1,1,'6050cd0e74219eb6c27dd2403df61dab0c276af3933e456178b21182e68357b8','2026-12-22 13:26:49','2026-12-21 13:26:49'),(2,4,'821dc380f8b5459c7d61749ea61560604f0f7ab5bfb6a6b5d7f4ee69515cbe98','2026-12-22 13:34:16','2026-12-21 13:34:16'),(3,5,'7e72bf80428d31dd8ad7ca8614faee009b43d87db656a49662777ef39aa24ee5','2026-12-22 13:36:32','2026-12-21 13:36:32'),(4,6,'ca730076aae652fdf89fa3a2d57e25c7898b4c1ebc09b372d6e9f59d40dc3b11','2026-12-22 13:37:06','2026-12-21 13:37:06'),(8,9,'e5759b410143ea978ffbd76453a7e2290413ecd7c6008536f6be8b1564d90822','2026-12-22 13:59:56','2026-12-21 13:59:56'),(9,10,'d98d9eb35d5b8d5a8066148709ec7b0563ddd5f02ae22574158e3aa35a8717bd','2026-12-22 14:10:03','2026-12-21 14:10:03'),(11,11,'1d4a6480ca227ba57a49f8d1bf453994f3309fb0587c9189e05d2914956a6d3f','2026-12-24 14:38:56','2026-12-23 14:38:56'),(12,11,'17d0bc8ca1a3f64d3a19267148b874bdfd55701e538b3b6988684b583fc598bc','2026-12-27 05:31:15','2026-12-26 05:31:15'),(15,11,'78a909c6f0d29554ab5a74e9891e4f4fe0305b14f32735ecdf1060abdbace1ef','2026-12-28 15:09:51','2026-12-27 15:09:51'),(16,11,'e4a859e93dbd013c80326a2fd7926e4e393a801ea8a7ef26dff5145ff7a92bd0','2026-12-30 12:50:01','2026-12-29 12:50:01');
/*!40000 ALTER TABLE `personal_access_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `supplier_id` bigint unsigned DEFAULT NULL,
  `product_name` varchar(150) NOT NULL,
  `sku` varchar(64) NOT NULL,
  `category` varchar(100) DEFAULT NULL,
  `cost_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `selling_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_business_sku` (`business_id`,`sku`),
  UNIQUE KEY `uq_products_business_id_id` (`business_id`,`id`),
  KEY `fk_products_supplier` (`business_id`,`supplier_id`),
  CONSTRAINT `fk_products_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_products_supplier` FOREIGN KEY (`business_id`, `supplier_id`) REFERENCES `suppliers` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_products_cost_price` CHECK ((`cost_price` >= 0)),
  CONSTRAINT `chk_products_selling_price` CHECK ((`selling_price` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=53 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,1,NULL,'Dolo','1000','Medicine ',50.00,60.00,'2026-12-21 13:49:42','2026-12-21 13:49:42'),(2,5,NULL,'1','100','Food Packets',5.00,6.00,'2026-12-23 14:37:53','2026-12-23 14:37:53'),(3,5,NULL,'USB-C Cable','NXR-001','Electronics',77.00,104.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(4,5,NULL,'HDMI Cable','NXR-002','Electronics',114.00,154.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(5,5,NULL,'Wireless Mouse','NXR-003','Electronics',151.00,204.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(6,5,NULL,'Keyboard','NXR-004','Electronics',188.00,254.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(7,5,NULL,'USB Hub','NXR-005','Electronics',225.00,304.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(8,5,NULL,'Laptop Stand','NXR-006','Electronics',262.00,354.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(9,5,NULL,'Webcam','NXR-007','Electronics',299.00,404.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(10,5,NULL,'Earphones','NXR-008','Electronics',336.00,454.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(11,5,NULL,'Power Bank','NXR-009','Electronics',373.00,504.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(12,5,NULL,'Bluetooth Speaker','NXR-010','Electronics',410.00,554.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(13,5,NULL,'A4 Notebook','NXR-011','Stationery',447.00,603.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(14,5,NULL,'Ball Pen Pack','NXR-012','Stationery',484.00,653.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(15,5,NULL,'Pencil Pack','NXR-013','Stationery',521.00,703.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(16,5,NULL,'Stapler','NXR-014','Stationery',558.00,753.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(17,5,NULL,'Staple Pins','NXR-015','Stationery',595.00,803.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(18,5,NULL,'Desk Organizer','NXR-016','Stationery',72.00,97.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(19,5,NULL,'Highlighter Pack','NXR-017','Stationery',109.00,147.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(20,5,NULL,'A4 Paper Ream','NXR-018','Stationery',146.00,197.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(21,5,NULL,'File Folder','NXR-019','Stationery',183.00,247.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(22,5,NULL,'Whiteboard Marker','NXR-020','Stationery',220.00,297.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(23,5,NULL,'Laptop Sleeve','NXR-021','Accessories',257.00,347.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(24,5,NULL,'Phone Stand','NXR-022','Accessories',294.00,397.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(25,5,NULL,'Screen Cleaner','NXR-023','Accessories',331.00,447.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(26,5,NULL,'Cable Organizer','NXR-024','Accessories',368.00,497.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(27,5,NULL,'Mouse Pad','NXR-025','Accessories',405.00,547.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(28,5,NULL,'Travel Adapter','NXR-026','Accessories',442.00,597.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(29,5,NULL,'Phone Case','NXR-027','Accessories',479.00,647.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(30,5,NULL,'Tempered Glass','NXR-028','Accessories',516.00,697.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(31,5,NULL,'Card Holder','NXR-029','Accessories',553.00,747.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(32,5,NULL,'USB Flash Drive','NXR-030','Accessories',590.00,796.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(33,5,NULL,'Tissue Box','NXR-031','Office Supplies',67.00,90.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(34,5,NULL,'Hand Wash','NXR-032','Office Supplies',104.00,140.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(35,5,NULL,'Cleaning Cloth','NXR-033','Office Supplies',141.00,190.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(36,5,NULL,'Desk Lamp','NXR-034','Office Supplies',178.00,240.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(37,5,NULL,'Extension Board','NXR-035','Office Supplies',215.00,290.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(38,5,NULL,'Battery Pack','NXR-036','Office Supplies',252.00,340.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(39,5,NULL,'Waste Basket','NXR-037','Office Supplies',289.00,390.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(40,5,NULL,'Cleaning Spray','NXR-038','Office Supplies',326.00,440.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(41,5,NULL,'Paper Clips','NXR-039','Office Supplies',363.00,490.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(42,5,NULL,'Packing Tape','NXR-040','Office Supplies',400.00,540.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(43,5,NULL,'Plastic Box Small','NXR-041','Storage',437.00,590.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(44,5,NULL,'Plastic Box Large','NXR-042','Storage',474.00,640.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(45,5,NULL,'Document Tray','NXR-043','Storage',511.00,690.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(46,5,NULL,'Storage Basket','NXR-044','Storage',548.00,740.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(47,5,NULL,'Pen Holder','NXR-045','Storage',585.00,790.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(48,5,NULL,'Drawer Divider','NXR-046','Storage',62.00,84.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(49,5,NULL,'Shelf Basket','NXR-047','Storage',99.00,134.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(50,5,NULL,'Zip Pouch','NXR-048','Storage',136.00,184.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(51,5,NULL,'Label Stickers','NXR-049','Storage',173.00,234.00,'2026-12-26 05:42:53','2026-12-26 05:42:53'),(52,5,NULL,'Bubble Wrap','NXR-050','Storage',210.00,284.00,'2026-12-26 05:42:53','2026-12-26 05:42:53');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_return_items`
--

DROP TABLE IF EXISTS `sales_return_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_return_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `return_id` bigint unsigned NOT NULL,
  `invoice_item_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `quantity` bigint unsigned NOT NULL,
  `refund_amount` decimal(14,2) NOT NULL,
  `restock` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_return_items_invoice_item` (`business_id`,`invoice_item_id`),
  KEY `fk_return_items_product` (`business_id`,`product_id`),
  KEY `idx_return_items_return` (`business_id`,`return_id`),
  CONSTRAINT `fk_return_items_invoice_item` FOREIGN KEY (`business_id`, `invoice_item_id`) REFERENCES `invoice_items` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_return_items_product` FOREIGN KEY (`business_id`, `product_id`) REFERENCES `products` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_return_items_return` FOREIGN KEY (`business_id`, `return_id`) REFERENCES `sales_returns` (`business_id`, `id`) ON DELETE CASCADE,
  CONSTRAINT `chk_return_item_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_return_item_refund` CHECK ((`refund_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_return_items`
--

LOCK TABLES `sales_return_items` WRITE;
/*!40000 ALTER TABLE `sales_return_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_return_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_returns`
--

DROP TABLE IF EXISTS `sales_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_returns` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `invoice_id` bigint unsigned NOT NULL,
  `return_number` varchar(50) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `refund_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `return_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_returns_business_number` (`business_id`,`return_number`),
  UNIQUE KEY `uq_returns_business_id_id` (`business_id`,`id`),
  KEY `fk_returns_invoice` (`business_id`,`invoice_id`),
  KEY `fk_returns_user` (`created_by`),
  KEY `idx_returns_business_date` (`business_id`,`return_date`),
  CONSTRAINT `fk_returns_invoice` FOREIGN KEY (`business_id`, `invoice_id`) REFERENCES `invoices` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_returns_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_return_refund` CHECK ((`refund_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_returns`
--

LOCK TABLES `sales_returns` WRITE;
/*!40000 ALTER TABLE `sales_returns` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock`
--

DROP TABLE IF EXISTS `stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `quantity` bigint unsigned NOT NULL DEFAULT '0',
  `reorder_level` bigint unsigned NOT NULL DEFAULT '0',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_business_product` (`business_id`,`product_id`),
  CONSTRAINT `fk_stock_product` FOREIGN KEY (`business_id`, `product_id`) REFERENCES `products` (`business_id`, `id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=64 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock`
--

LOCK TABLES `stock` WRITE;
/*!40000 ALTER TABLE `stock` DISABLE KEYS */;
INSERT INTO `stock` VALUES (1,1,1,900,100,'2026-12-21 13:49:50'),(4,5,2,899,100,'2026-12-23 14:38:00'),(8,5,3,10,6,'2026-12-26 05:42:53'),(9,5,4,17,7,'2026-12-26 05:42:53'),(10,5,5,24,8,'2026-12-26 05:42:53'),(11,5,6,31,9,'2026-12-26 05:42:53'),(12,5,7,38,10,'2026-12-26 05:42:53'),(13,5,8,45,5,'2026-12-26 05:42:53'),(14,5,9,4,6,'2026-12-26 05:42:53'),(15,5,10,11,7,'2026-12-26 05:42:53'),(16,5,11,18,8,'2026-12-26 05:42:53'),(17,5,12,25,9,'2026-12-26 05:42:53'),(18,5,13,32,10,'2026-12-26 05:42:53'),(19,5,14,39,5,'2026-12-26 05:42:53'),(20,5,15,46,6,'2026-12-26 05:42:53'),(21,5,16,5,7,'2026-12-26 05:42:53'),(22,5,17,12,8,'2026-12-26 05:42:53'),(23,5,18,19,9,'2026-12-26 05:42:53'),(24,5,19,26,10,'2026-12-26 05:42:53'),(25,5,20,33,5,'2026-12-26 05:42:53'),(26,5,21,40,6,'2026-12-26 05:42:53'),(27,5,22,47,7,'2026-12-26 05:42:53'),(28,5,23,6,8,'2026-12-26 05:42:53'),(29,5,24,13,9,'2026-12-26 05:42:53'),(30,5,25,20,10,'2026-12-26 05:42:53'),(31,5,26,27,5,'2026-12-26 05:42:53'),(32,5,27,34,6,'2026-12-26 05:42:53'),(33,5,28,41,7,'2026-12-26 05:42:53'),(34,5,29,48,8,'2026-12-26 05:42:53'),(35,5,30,7,9,'2026-12-26 05:42:53'),(36,5,31,14,10,'2026-12-26 05:42:53'),(37,5,32,21,5,'2026-12-26 05:42:53'),(38,5,33,28,6,'2026-12-26 05:42:53'),(39,5,34,35,7,'2026-12-26 05:42:53'),(40,5,35,42,8,'2026-12-26 05:42:53'),(41,5,36,49,9,'2026-12-26 05:42:53'),(42,5,37,8,10,'2026-12-26 05:42:53'),(43,5,38,15,5,'2026-12-26 05:42:53'),(44,5,39,22,6,'2026-12-26 05:42:53'),(45,5,40,27,7,'2026-12-26 07:04:37'),(46,5,41,26,8,'2026-12-26 05:43:07'),(47,5,42,43,9,'2026-12-26 05:42:53'),(48,5,43,50,10,'2026-12-26 05:42:53'),(49,5,44,9,5,'2026-12-26 05:42:53'),(50,5,45,16,6,'2026-12-26 05:42:53'),(51,5,46,23,7,'2026-12-26 05:42:53'),(52,5,47,30,8,'2026-12-26 05:42:53'),(53,5,48,37,9,'2026-12-26 05:42:53'),(54,5,49,44,10,'2026-12-26 05:42:53'),(55,5,50,3,5,'2026-12-26 05:42:53'),(56,5,51,10,6,'2026-12-26 05:42:53'),(57,5,52,17,7,'2026-12-26 05:42:53');
/*!40000 ALTER TABLE `stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_movements`
--

DROP TABLE IF EXISTS `stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movements` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `movement_type` enum('IN','OUT') NOT NULL,
  `quantity` bigint unsigned NOT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_stock_movements_user` (`created_by`),
  KEY `idx_stock_movements_business_product` (`business_id`,`product_id`),
  KEY `idx_stock_movements_created_at` (`created_at`),
  CONSTRAINT `fk_stock_movements_product` FOREIGN KEY (`business_id`, `product_id`) REFERENCES `products` (`business_id`, `id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_stock_movements_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_stock_movement_quantity` CHECK ((`quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=59 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_movements`
--

LOCK TABLES `stock_movements` WRITE;
/*!40000 ALTER TABLE `stock_movements` DISABLE KEYS */;
INSERT INTO `stock_movements` VALUES (1,1,1,'IN',1000,'Opening stock',7,'2026-12-21 13:49:42'),(2,1,1,'OUT',100,'INV-1-20261221134950-8ADAE0',7,'2026-12-21 13:49:50'),(3,5,2,'IN',1000,'Opening stock',11,'2026-12-23 14:37:53'),(4,5,2,'OUT',100,'INV-5-20261223143800-95BD6F',11,'2026-12-23 14:38:00'),(5,5,2,'OUT',1,'INV-5-20261223143800-0F8737',11,'2026-12-23 14:38:00'),(6,5,3,'IN',10,'Opening stock',11,'2026-12-26 05:42:53'),(7,5,4,'IN',17,'Opening stock',11,'2026-12-26 05:42:53'),(8,5,5,'IN',24,'Opening stock',11,'2026-12-26 05:42:53'),(9,5,6,'IN',31,'Opening stock',11,'2026-12-26 05:42:53'),(10,5,7,'IN',38,'Opening stock',11,'2026-12-26 05:42:53'),(11,5,8,'IN',45,'Opening stock',11,'2026-12-26 05:42:53'),(12,5,9,'IN',4,'Opening stock',11,'2026-12-26 05:42:53'),(13,5,10,'IN',11,'Opening stock',11,'2026-12-26 05:42:53'),(14,5,11,'IN',18,'Opening stock',11,'2026-12-26 05:42:53'),(15,5,12,'IN',25,'Opening stock',11,'2026-12-26 05:42:53'),(16,5,13,'IN',32,'Opening stock',11,'2026-12-26 05:42:53'),(17,5,14,'IN',39,'Opening stock',11,'2026-12-26 05:42:53'),(18,5,15,'IN',46,'Opening stock',11,'2026-12-26 05:42:53'),(19,5,16,'IN',5,'Opening stock',11,'2026-12-26 05:42:53'),(20,5,17,'IN',12,'Opening stock',11,'2026-12-26 05:42:53'),(21,5,18,'IN',19,'Opening stock',11,'2026-12-26 05:42:53'),(22,5,19,'IN',26,'Opening stock',11,'2026-12-26 05:42:53'),(23,5,20,'IN',33,'Opening stock',11,'2026-12-26 05:42:53'),(24,5,21,'IN',40,'Opening stock',11,'2026-12-26 05:42:53'),(25,5,22,'IN',47,'Opening stock',11,'2026-12-26 05:42:53'),(26,5,23,'IN',6,'Opening stock',11,'2026-12-26 05:42:53'),(27,5,24,'IN',13,'Opening stock',11,'2026-12-26 05:42:53'),(28,5,25,'IN',20,'Opening stock',11,'2026-12-26 05:42:53'),(29,5,26,'IN',27,'Opening stock',11,'2026-12-26 05:42:53'),(30,5,27,'IN',34,'Opening stock',11,'2026-12-26 05:42:53'),(31,5,28,'IN',41,'Opening stock',11,'2026-12-26 05:42:53'),(32,5,29,'IN',48,'Opening stock',11,'2026-12-26 05:42:53'),(33,5,30,'IN',7,'Opening stock',11,'2026-12-26 05:42:53'),(34,5,31,'IN',14,'Opening stock',11,'2026-12-26 05:42:53'),(35,5,32,'IN',21,'Opening stock',11,'2026-12-26 05:42:53'),(36,5,33,'IN',28,'Opening stock',11,'2026-12-26 05:42:53'),(37,5,34,'IN',35,'Opening stock',11,'2026-12-26 05:42:53'),(38,5,35,'IN',42,'Opening stock',11,'2026-12-26 05:42:53'),(39,5,36,'IN',49,'Opening stock',11,'2026-12-26 05:42:53'),(40,5,37,'IN',8,'Opening stock',11,'2026-12-26 05:42:53'),(41,5,38,'IN',15,'Opening stock',11,'2026-12-26 05:42:53'),(42,5,39,'IN',22,'Opening stock',11,'2026-12-26 05:42:53'),(43,5,40,'IN',29,'Opening stock',11,'2026-12-26 05:42:53'),(44,5,41,'IN',36,'Opening stock',11,'2026-12-26 05:42:53'),(45,5,42,'IN',43,'Opening stock',11,'2026-12-26 05:42:53'),(46,5,43,'IN',50,'Opening stock',11,'2026-12-26 05:42:53'),(47,5,44,'IN',9,'Opening stock',11,'2026-12-26 05:42:53'),(48,5,45,'IN',16,'Opening stock',11,'2026-12-26 05:42:53'),(49,5,46,'IN',23,'Opening stock',11,'2026-12-26 05:42:53'),(50,5,47,'IN',30,'Opening stock',11,'2026-12-26 05:42:53'),(51,5,48,'IN',37,'Opening stock',11,'2026-12-26 05:42:53'),(52,5,49,'IN',44,'Opening stock',11,'2026-12-26 05:42:53'),(53,5,50,'IN',3,'Opening stock',11,'2026-12-26 05:42:53'),(54,5,51,'IN',10,'Opening stock',11,'2026-12-26 05:42:53'),(55,5,52,'IN',17,'Opening stock',11,'2026-12-26 05:42:53'),(56,5,41,'OUT',10,'INV-5-20261226054307-4F2412',11,'2026-12-26 05:43:07'),(57,5,40,'OUT',1,'INV-5-20261226070428-A9258F',11,'2026-12-26 07:04:28'),(58,5,40,'OUT',1,'INV-5-20261226070437-306590',11,'2026-12-26 07:04:37');
/*!40000 ALTER TABLE `stock_movements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `business_id` bigint unsigned NOT NULL,
  `supplier_name` varchar(150) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_suppliers_business_id_id` (`business_id`,`id`),
  CONSTRAINT `fk_suppliers_business` FOREIGN KEY (`business_id`) REFERENCES `businesses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `must_change_password` tinyint(1) NOT NULL DEFAULT '0',
  `password_changed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Prasheel','prasheel0106@gmail.com','$2y$12$C6M67IihjoFu9gaQ/9AN5uX/0W607AtAsuJpS9jNYGsejOq.3R8uK','2026-12-21 13:26:49','2026-12-21 13:26:49',0,NULL),(4,'Prasheel','prasheelshahlj@gmail.com','$2y$12$CRJONBqnH40lkeCZzQRIU.98LY4L7diZ4wHWwoSlwpPnB7kvpiLPW','2026-12-21 13:34:16','2026-12-21 13:34:16',0,NULL),(5,'Prasheel','123@gmail.com','$2y$12$FZiCujPnw.2JVnHPFwMGE..2NaCXRk8j5kifDoeDHAc0VBZU4ZoR6','2026-12-21 13:36:32','2026-12-21 13:36:32',0,NULL),(6,'Prasheel','456@gmail.com','$2y$12$MRdhpI5vfA26Pmpo.em3V.Wilcc553CMIgj4dX0NbfKmK/CDb9Dwi','2026-12-21 13:37:06','2026-12-21 13:37:06',0,NULL),(7,'Prasheel','789@gmail.com','$2y$12$p5vDuM.lnwQUo3c4djuwP.WdG7Q9hL/VNJZo1h2oWz4qA1Ptx/Es.','2026-12-21 13:44:50','2026-12-21 13:44:50',0,NULL),(8,'Prasheel Shah','901@gmail.com','$2y$12$D0gg5RNV8sHYz56Hn1FUqeUOK/XLfAyuO8PLbTo331iVf1ZmHsmfC','2026-12-21 13:53:54','2026-12-21 13:53:54',0,NULL),(9,'Bookmy Ticket','12@gmail.com','$2y$12$H1GJS3fzowvAUEgYe069YOsg/Tr4arAFOrYx6D3ViuQoP7rP2oo.u','2026-12-21 13:59:56','2026-12-21 13:59:56',0,NULL),(10,'!@','!_@gmai.com','$2y$12$7PZHqNTMXoCtFMkO21BLv.3xj3VDZQC2.CiHZ7.cUcvKLaf9MT8Wu','2026-12-21 14:10:03','2026-12-21 14:10:03',0,NULL),(11,'Prasheel','90@gmail.com','$2y$12$xicFACOplzN6XDNWqzg0YubBtG8jQSnEbcCC7W.fr4dzXpYYJ3NF6','2026-12-23 14:37:07','2026-12-23 14:37:07',0,NULL),(12,'Tejas Desai','tejas.desai@example.com','$2y$12$.5UEB1iOTxLCbY7DtGpzQ./JYgbr20JX/OAmglV8K.TmDH/CUKfQC','2026-12-27 13:46:00','2026-12-27 13:46:00',0,NULL),(13,'Diya Agarwal','diya.agarwal@example.com','$2y$12$eV6p3AANW.k0HR5J39UV3.1m2KBEWC5LmgzsC8IsTJz0AftLhommq','2026-12-27 13:46:01','2026-12-27 13:46:01',0,NULL),(14,'Riya Sharma','riya.sharma@example.com','$2y$12$aHmxTc8wTeAB1/r98EH32.x79UFSfHeMvTABXE4el3UwjWhC5x916','2026-12-27 13:46:01','2026-12-27 13:46:01',0,NULL),(15,'Siddharth Joshi','siddharth.joshi@example.com','$2y$12$QKD7wtquuIdtN/p2ZAdrjeDlEayiSlCyy0UsoWFeF3fv62BVnLgQy','2026-12-27 13:46:01','2026-12-27 13:46:01',0,NULL),(16,'Simran Desai','simran.desai@example.com','$2y$12$4REeraBwSINYpWP73yDSJOqNaJORo63efyum6tKmawNOa5l38mvhm','2026-12-27 13:46:01','2026-12-27 13:46:01',0,NULL),(17,'Kriti Agarwal','kriti.agarwal@example.com','$2y$12$JgVMgWywv6nd/KkO4JSUX.P5UvDgMtc30M.dbNJOTNm/oWS8W/bxC','2026-12-27 13:46:01','2026-12-27 13:46:01',0,NULL),(18,'Kunal Mehta','kunal.mehta@example.com','$2y$12$uKqOgGKFlkY/uPbKMNZjJOEzZibfmFbLD9nYKYwuhty0bWAbOoZIi','2026-12-27 13:46:02','2026-12-27 13:46:02',0,NULL),(19,'Mansi Chauhan','mansi.chauhan@example.com','$2y$12$6PA.JSkXw.6er1vdPDiaku/vHSS74Fb9p8HMAusdCwW.vOsMhTIGe','2026-12-27 13:46:02','2026-12-27 13:46:02',0,NULL),(20,'Rohan Patel','rohan.patel@example.com','$2y$12$ZF8s70Z2d9yEGUVF3wz5QOTpq6uitWWpEMRHCPLxS0m6oDw10.5PW','2026-12-27 13:46:02','2026-12-27 13:46:02',0,NULL),(21,'Ishita Kumar','ishita.kumar@example.com','$2y$12$A8rXucV46wgBHpV9SPLij.a0h7yzOlTZctwJFymRpy7pKAH0DbL.q','2026-12-27 13:46:02','2026-12-27 13:46:02',0,NULL),(22,'Siddharth Rao','siddharth.rao@example.com','$2y$12$sP3We0cdYmg/cEzJXUYU5uxm8NQYUyGIJTQquTAevcH5Ifmzxbboq','2026-12-27 13:46:02','2026-12-27 13:46:02',0,NULL),(23,'Parth Patel','parth.patel@example.com','$2y$12$PJzYKUlYbmrz92oC99lZN.HokU.3IiTMT9wUPY0Q82MEzwiNHmG9.','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(24,'Shreya Kumar','shreya.kumar@example.com','$2y$12$uDlQpvu2ydlKVCp4Y9bSROHPFwtLfq3L/d0oOIXOTYjga9KxGEj7C','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(25,'Bhavna Parekh','bhavna.parekh@example.com','$2y$12$bFIrXBZaETCedbaMhIGY7OVKk3WPrMt4iXcrrhfV1cB6mu0m6V5vC','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(26,'Shivam Pillai','shivam.pillai@example.com','$2y$12$VZKOn3u.rPu7yTkDbXb4zOjysZWnsRev7Tp.iRrmi/XlhjW49bNHK','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(27,'Ishaan Sharma','ishaan.sharma@example.com','$2y$12$XyxQ3aHOi9esYoGF8uKkL.8J/AcGON4rm7jf8/R7AThm.1eXK4K2e','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(28,'Vedant Bhatt','vedant.bhatt@example.com','$2y$12$ogwK.00DV6oqGwnjdn/1CO2gu2P2OxR/BDlEyGPQchTpf4nLYYtbO','2026-12-27 13:46:03','2026-12-27 13:46:03',0,NULL),(29,'Riya Vyas','riya.vyas@example.com','$2y$12$EhoKVzcvHlCUoD4eHH.cCOrZtfyN6rEJDj1eIoBtHIK937y6zmUyC','2026-12-27 13:46:04','2026-12-27 13:46:04',0,NULL),(30,'Aarav Doshi','aarav.doshi@example.com','$2y$12$dQORpD84Bc98RVtKGvBGle5Lb2ynZ2ajGjY45qCgct4L3OR7Ety/W','2026-12-27 13:46:04','2026-12-27 15:10:07',1,NULL),(31,'Aditya Kapoor','aditya.kapoor@example.com','$2y$12$Bo.ABtkqs.yX9x3qUSQbb.nwJTFYuneP8.fGm4fpaGBdOYFshmyAS','2026-12-27 13:46:04','2026-12-27 13:46:04',0,NULL),(32,'Anjali Nair','anjali.nair@example.com','$2y$12$72lwGZAqGpT0iPzkWe49mO9ZoEUQIZeAi0UBi3z37N3BdU4UfWQVy','2026-12-27 13:46:04','2026-12-27 13:46:04',0,NULL),(33,'Riya Joshi','riya.joshi@example.com','$2y$12$9WxePTByEzDiFwtwM3KSeOK95Amy9s621U1gjRKIFcIy4vqbtJIIO','2026-12-27 13:46:04','2026-12-27 13:46:04',0,NULL),(34,'Priya Doshi','priya.doshi@example.com','$2y$12$h9nAgTzaUJ60Y4Q3kkYZMuaXcxM2cO3qmpT6eHbxQd.KCuYV08di2','2026-12-27 13:46:05','2026-12-27 13:46:05',0,NULL),(35,'Pooja Desai','pooja.desai@example.com','$2y$12$xsivs9M/NbGC2xFN9evrLOAIFU/Bh219jO2hZ27P0n1dJdvFfC5Yu','2026-12-27 13:46:05','2026-12-27 13:46:05',0,NULL),(36,'Ishita Verma','ishita.verma@example.com','$2y$12$JfdcXPkKJ3rAEl4BknJIOeyKp1PwtBfmV8rMiqy9IzqcfDfI77s6K','2026-12-27 13:46:05','2026-12-27 13:46:05',0,NULL),(37,'Kabir Gupta','kabir.gupta@example.com','$2y$12$Zn63wPZ46WBmYhjg/lbTGu1hk31vwm8UbobFqI3ce0L/UNjx.F2Ha','2026-12-27 13:46:05','2026-12-27 13:46:05',0,NULL),(38,'Harsh Thakkar','harsh.thakkar@example.com','$2y$12$W4pwe8xQwU1Wci.qwEu1s.bUdRdZ0yU.OhFOpy43jhMHjfwgfSFY6','2026-12-27 13:46:05','2026-12-27 13:46:05',0,NULL),(39,'Karan Vyas','karan.vyas@example.com','$2y$12$IGjB6V6DcFQ6LkU3ISU0bepLXKSijfaNy0H9likh6WGD3g2wnsBEm','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(40,'Rohan Agarwal','rohan.agarwal@example.com','$2y$12$I69JpB2ppTS1dRw2cHZ.IOAs766DhFMMxN0CiepTW.Oa5G7EuIob6','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(41,'Lavanya Pillai','lavanya.pillai@example.com','$2y$12$LgiATU8L6ivvZaVIVLhdUOg6CZ1z8Uqu5/pIbkcwrU/A6pZChyBNm','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(42,'Meera Jain','meera.jain@example.com','$2y$12$QNEs1eIgXX9DScMalZGK9eqtrLvggywv8LmM6CvI3T5ots4hGlEXi','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(43,'Manav Mehta','manav.mehta@example.com','$2y$12$wLHcaiElKwTWm3hVOcoz5us5cDYkj8BA6kfs/vtU/3/Lyo3kxysD6','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(44,'Shreya Reddy','shreya.reddy@example.com','$2y$12$jfUpUtwc6C0lbHtiB9AerePVsMZH2fleyWF36FSF3KDztkVsstYZi','2026-12-27 13:46:06','2026-12-27 13:46:06',0,NULL),(45,'Tejas Thakkar','tejas.thakkar@example.com','$2y$12$sBn6NUDNBz27t26jVI2scOQsvX2dL0LdRwz4/8cxVUWaLHkeAUwqm','2026-12-27 13:46:07','2026-12-27 13:46:07',0,NULL),(46,'Neha Bhatt','neha.bhatt@example.com','$2y$12$6hVROCUPLf3/nAW..q4AJ..WLmsxJKsqmc6suhZK5/tqRQo7uQ47e','2026-12-27 13:46:07','2026-12-27 13:46:07',0,NULL),(47,'Rahul Kapoor','rahul.kapoor@example.com','$2y$12$icdfypske8LJ5M9eRTZb2O5tvARepRW4gOxfpuywUZTLhvRamPvlm','2026-12-27 13:46:07','2026-12-27 13:46:07',0,NULL),(48,'Vihaan Shah','vihaan.shah@example.com','$2y$12$a1vB3GswZhUtIL87nAnE4.vrs16efkch04l4HOJBGxu7zCUfAJEsa','2026-12-27 13:46:07','2026-12-27 13:46:07',0,NULL),(49,'Varun Sharma','varun.sharma@example.com','$2y$12$oQguha6I4exib9Z7l7s5dOS6ytqsLkVSZC4udd/GOwalEDilZFSIa','2026-12-27 13:46:07','2026-12-27 13:46:07',0,NULL),(50,'Trisha Reddy','trisha.reddy@example.com','$2y$12$PFF07vjpfcZkiyJX3N6MD.fSIOHPWwzf/SaBoRlrfHz5KSBNeBKua','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(51,'Ishita Bose','ishita.bose@example.com','$2y$12$fBv6MuENiwnWsx1ulYKkAe1O.2jbxMk7Dl0caxF1kHGwd5YtIOznm','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(52,'Siddharth Bose','siddharth.bose@example.com','$2y$12$P.kgxfbIgBZtRlJvG3foWeRSuYNji1S9jFDKpcKZMR2ElmevQ1c.y','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(53,'Kabir Verma','kabir.verma@example.com','$2y$12$ggYb8QwhI7pfmDwPipjt.uyPUBZd8rUmQw/97uJF/vx7j09Fd1SQ2','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(54,'Riya Modi','riya.modi@example.com','$2y$12$Wze4JVJiisuZ4kpqBLOeIOxx9mtoe3WB9C8Pten.XaIY1l9HfXyFu','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(55,'Tejas Menon','tejas.menon@example.com','$2y$12$jewNFCMmXLGsvSoYJXD6geWA8OJpXWcA3ql06VAeOQIqzBvWliWhW','2026-12-27 13:46:08','2026-12-27 13:46:08',0,NULL),(56,'Neha Singh','neha.singh@example.com','$2y$12$9DpqjZwZr/3MFiD2sPHCbOZy1JpbTb9TbzVKW01aWs1q2Zyy91UDS','2026-12-27 13:46:09','2026-12-27 13:46:09',0,NULL),(57,'Neha Gupta','neha.gupta@example.com','$2y$12$YzmIvZunKoD6oZzmfYpvUOfndRGwW5UqFMIulTYwCxPK45uHjkWC6','2026-12-27 13:46:09','2026-12-27 13:46:09',0,NULL),(58,'Priya Malhotra','priya.malhotra@example.com','$2y$12$CyGEUxUWpjorz/mUV5Zf.Oe34PV7/hYigN6wPmOSHVWI8k5v3dG96','2026-12-27 13:46:09','2026-12-27 13:46:09',0,NULL),(59,'Riya Kapoor','riya.kapoor@example.com','$2y$12$eLAW3YbR/Ih5Ki4lHitu1OkdKhgiC0Wqo.u3VvOOrMQNuRRfg3Lau','2026-12-27 13:46:09','2026-12-27 13:46:09',0,NULL),(60,'Kriti Parekh','kriti.parekh@example.com','$2y$12$4DI4qHnsyVfSxyXMAnSmBubgtDdVk8nGnbgGFYlK0rHTE8T/v7ngO','2026-12-27 13:46:09','2026-12-27 13:46:09',0,NULL),(61,'Vihaan Thakkar','vihaan.thakkar@example.com','$2y$12$KJmou4KtGkEcc62VMqvPJuQNNDNumLoN1vLRXFagRBleHBcexr31q','2026-12-27 13:46:10','2026-12-27 13:46:10',0,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-29 16:23:04
