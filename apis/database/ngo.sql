-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: ngo
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `ngo`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `ngo` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `ngo`;

--
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `activity_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `session_id` varchar(100) NOT NULL,
  `user_type` varchar(50) NOT NULL DEFAULT 'guest',
  `donor_id` bigint(20) unsigned DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `name` varchar(150) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `page_url` varchar(500) NOT NULL,
  `page_title` varchar(255) DEFAULT NULL,
  `referrer` varchar(500) DEFAULT NULL,
  `event_category` varchar(100) NOT NULL,
  `event_action` varchar(100) NOT NULL,
  `event_label` varchar(255) DEFAULT NULL,
  `event_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`event_data`)),
  `step_number` int(11) DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'info',
  `error_message` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `device_type` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `activity_logs_donor_id_foreign` (`donor_id`),
  KEY `activity_logs_session_id_created_at_index` (`session_id`,`created_at`),
  KEY `activity_logs_email_created_at_index` (`email`,`created_at`),
  KEY `activity_logs_session_id_index` (`session_id`),
  KEY `activity_logs_user_type_index` (`user_type`),
  KEY `activity_logs_email_index` (`email`),
  KEY `activity_logs_event_category_index` (`event_category`),
  KEY `activity_logs_event_action_index` (`event_action`),
  KEY `activity_logs_status_index` (`status`),
  CONSTRAINT `activity_logs_donor_id_foreign` FOREIGN KEY (`donor_id`) REFERENCES `donors` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,'test_sess_001','guest',NULL,NULL,NULL,NULL,'/donate','Donate - Radiant NGO',NULL,'donation_funnel','amount_selected','Amount selected: 5000','{\"amount\":5000,\"designation\":\"education\"}',NULL,'info',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','desktop','2026-10-09 06:08:46','2026-10-09 06:08:46'),(2,'sess_vikram_101','guest',NULL,'vikram@example.com','Vikram Sharma',NULL,'/ngo/','Radiant India Foundation',NULL,'navigation','page_view',NULL,NULL,1,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(3,'sess_vikram_101','guest',NULL,'vikram@example.com','Vikram Sharma',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_view',NULL,NULL,2,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(4,'sess_vikram_101','guest',NULL,'vikram@example.com','Vikram Sharma',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_email_entered',NULL,'{\"email\":\"vikram@example.com\",\"is_new\":true}',3,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(5,'sess_vikram_101','guest',NULL,'vikram@example.com','Vikram Sharma',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_initiated',NULL,'{\"amount\":2500,\"designation\":\"education\",\"order_id\":\"order_test_v101\"}',4,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(6,'sess_vikram_101','guest',NULL,'vikram@example.com','Vikram Sharma',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_dismissed',NULL,'{\"reason\":\"modal_closed_by_user\",\"amount\":2500}',5,'dropped_off','Donor closed Razorpay checkout without entering payment details (Drop-off)','127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(7,'sess_priya_202','guest',NULL,'priya@example.com','Priya Patel',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_view',NULL,NULL,1,'info',NULL,'127.0.0.1',NULL,'mobile','2026-10-09 06:27:56','2026-10-09 06:27:56'),(8,'sess_priya_202','guest',NULL,'priya@example.com','Priya Patel',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_email_entered',NULL,'{\"email\":\"priya@example.com\"}',2,'info',NULL,'127.0.0.1',NULL,'mobile','2026-10-09 06:27:56','2026-10-09 06:27:56'),(9,'sess_priya_202','guest',NULL,'priya@example.com','Priya Patel',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_initiated',NULL,'{\"amount\":5000,\"designation\":\"health\"}',3,'info',NULL,'127.0.0.1',NULL,'mobile','2026-10-09 06:27:56','2026-10-09 06:27:56'),(10,'sess_priya_202','guest',NULL,'priya@example.com','Priya Patel',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_failed',NULL,'{\"error_code\":\"BAD_REQUEST_ERROR\",\"error_step\":\"payment_authorization\"}',4,'failed','BAD_REQUEST_ERROR: Payment processing failed due to bank server timeout','127.0.0.1',NULL,'mobile','2026-10-09 06:27:56','2026-10-09 06:27:56'),(11,'sess_rajesh_303','guest',NULL,'rajesh@example.com','Rajesh Kumar',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_view',NULL,NULL,1,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(12,'sess_rajesh_303','guest',NULL,'rajesh@example.com','Rajesh Kumar',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','donate_email_entered',NULL,'{\"email\":\"rajesh@example.com\"}',2,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(13,'sess_rajesh_303','donor',NULL,'rajesh@example.com','Rajesh Kumar',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'auth','otp_verified_success',NULL,NULL,3,'success',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(14,'sess_rajesh_303','donor',NULL,'rajesh@example.com','Rajesh Kumar',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_initiated',NULL,'{\"amount\":10000,\"designation\":\"general\"}',4,'info',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(15,'sess_rajesh_303','donor',NULL,'rajesh@example.com','Rajesh Kumar',NULL,'/ngo/donate','Support Our Mission - Radiant NGO',NULL,'donation_funnel','payment_success',NULL,'{\"amount\":10000,\"razorpay_payment_id\":\"pay_RajeshLive999\"}',5,'success',NULL,'127.0.0.1',NULL,'desktop','2026-10-09 06:27:56','2026-10-09 06:27:56'),(16,'test_sess','guest',NULL,'test@example.com',NULL,NULL,'/donate',NULL,NULL,'interaction','donate_email_entered',NULL,NULL,NULL,'info',NULL,'127.0.0.1','node','desktop','2026-10-11 23:30:08','2026-10-11 23:30:08');
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `auditable_type` varchar(100) DEFAULT NULL,
  `auditable_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) NOT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload`)),
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_user` (`user_id`),
  KEY `idx_audit_logs_action_created` (`action`,`created_at`),
  KEY `idx_audit_logs_created_at` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=100 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,NULL,'DONATION_EMAILS_DISPATCHED','donations',3,'127.0.0.1','Symfony','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-08 02:16:11'),(2,NULL,'PASSWORD_RESET_MAIL_SENT','users',NULL,'127.0.0.1','Symfony','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-08 02:22:42'),(3,NULL,'PAYMENT_INITIATED_PENDING','donations',4,'127.0.0.1','Symfony','{\"reference\":\"DN-20261008-TEST61\",\"order_id\":\"order_cu11f3qtx1qjxq\",\"amount\":5000}','2026-10-08 02:48:24'),(4,NULL,'PAYMENT_FAILED_REPORTED','donations',4,'127.0.0.1','Symfony','{\"error_code\":\"BAD_REQUEST_ERROR\",\"error_description\":\"Payment cancelled by user or card declined by bank\",\"error_reason\":null}','2026-10-08 02:48:24'),(5,1,'RAZORPAY_SYNC_EXECUTED','donations',NULL,'127.0.0.1','Symfony','{\"checked_count\":0,\"confirmed_count\":0,\"failed_count\":0,\"still_pending_count\":0,\"total_confirmed_amount\":0}','2026-10-08 02:48:24'),(6,NULL,'PAYMENT_INITIATED_PENDING','donations',5,'127.0.0.1','Symfony','{\"reference\":\"DN-20261008-VER50\",\"order_id\":\"order_owbrh5e8lrnh0h\",\"amount\":2500}','2026-10-08 02:48:24'),(7,NULL,'DONATION_EMAILS_DISPATCHED','donations',5,'127.0.0.1','Symfony','{\"donor_email\":\"sunil.verma@example.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-08 02:48:52'),(8,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',5,'127.0.0.1','Symfony','{\"payment_id\":\"pay_test_387919\",\"amount\":\"2500.00\",\"reference\":\"DN-20261008-VER50\"}','2026-10-08 02:48:52'),(9,NULL,'PAYMENT_INITIATED_PENDING','donations',6,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261008-E54498\",\"order_id\":\"order_gatxvv1dzftlko\",\"amount\":1000}','2026-10-08 02:56:19'),(10,NULL,'PAYMENT_FAILED_REPORTED','donations',6,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"error_code\":\"BAD_REQUEST_ERROR\",\"error_description\":\"Your payment has been cancelled. Try again or complete the payment later.\",\"error_reason\":\"payment_cancelled\"}','2026-10-08 02:58:08'),(11,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','Symfony',NULL,'2026-10-08 03:07:00'),(12,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','curl/8.21.0',NULL,'2026-10-08 03:13:58'),(13,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-08 07:36:24'),(14,NULL,'DONOR_WELCOME_MAIL_SENT','donors',2,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"firsttimevisitor999@example.com\"}','2026-10-09 05:58:27'),(15,NULL,'DONOR_WELCOME_TRIGGERED','donors',2,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"firsttimevisitor999@example.com\",\"first_time\":true}','2026-10-09 05:58:27'),(16,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 05:58:46'),(17,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 05:58:46'),(18,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 05:59:36'),(19,NULL,'DONOR_PROFILE_UPDATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 05:59:47'),(20,NULL,'PAYMENT_INITIATED_PENDING','donations',7,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-D7DF70\",\"order_id\":\"order_yjvrbgheikdap1\",\"amount\":1000}','2026-10-09 06:02:30'),(21,NULL,'DONATION_EMAILS_DISPATCHED','donations',7,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:03:22'),(22,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',7,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_TlnJcT4OaHDg4k\",\"amount\":\"1000.00\",\"reference\":\"DN-20261009-D7DF70\"}','2026-10-09 06:03:22'),(23,NULL,'PAYMENT_INITIATED_PENDING','donations',8,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-C967EB\",\"order_id\":\"order_48w6mkcrlkresq\",\"amount\":2500}','2026-10-09 06:05:33'),(24,NULL,'DONATION_EMAILS_DISPATCHED','donations',8,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:06:09'),(25,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',8,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_TlnMl3kcFvSItu\",\"amount\":\"2500.00\",\"reference\":\"DN-20261009-C967EB\"}','2026-10-09 06:06:09'),(26,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Symfony','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:33:08'),(27,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:35:37'),(28,NULL,'DONOR_WELCOME_TRIGGERED','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\",\"first_time\":true}','2026-10-09 06:35:37'),(29,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:43:04'),(30,NULL,'DONOR_WELCOME_TRIGGERED','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\",\"first_time\":false,\"mail_sent\":true}','2026-10-09 06:43:04'),(31,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:43:09'),(32,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:43:09'),(33,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Unknown','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:43:10'),(34,NULL,'PAYMENT_INITIATED_PENDING','donations',9,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-8DDEFD\",\"order_id\":\"order_dxznxghztrd9cy\",\"amount\":2500}','2026-10-09 06:44:27'),(35,NULL,'DONATION_EMAILS_DISPATCHED','donations',9,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:45:05'),(36,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',9,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_Tlo1svabwRKtt5\",\"amount\":\"2500.00\",\"reference\":\"DN-20261009-8DDEFD\"}','2026-10-09 06:45:05'),(37,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:45:11'),(38,NULL,'DONOR_WELCOME_TRIGGERED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\",\"first_time\":false,\"mail_sent\":true}','2026-10-09 06:45:11'),(39,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:47:23'),(40,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:47:23'),(41,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:48:45'),(42,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:48:45'),(43,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:49:00'),(44,NULL,'PAYMENT_INITIATED_PENDING','donations',10,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-442CF2\",\"order_id\":\"order_dd3c4yt1ex9njy\",\"amount\":1000}','2026-10-09 06:49:02'),(45,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:52:34'),(46,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:52:34'),(47,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:52:48'),(48,NULL,'PAYMENT_INITIATED_PENDING','donations',11,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-0AED0A\",\"order_id\":\"order_jyiipky20lus56\",\"amount\":1000}','2026-10-09 06:52:49'),(49,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:59:10'),(50,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:59:10'),(51,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 06:59:27'),(52,NULL,'PAYMENT_INITIATED_PENDING','donations',12,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-4EB9CC\",\"order_id\":\"order_wwfqasjxfewhde\",\"amount\":1000}','2026-10-09 06:59:43'),(53,NULL,'DONATION_EMAILS_DISPATCHED','donations',12,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:00:22'),(54,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',12,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_TloHzOcx3DgSQD\",\"amount\":\"1000.00\",\"reference\":\"DN-20261009-4EB9CC\"}','2026-10-09 07:00:22'),(55,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:00:27'),(56,NULL,'DONOR_WELCOME_TRIGGERED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\",\"first_time\":false,\"mail_sent\":true}','2026-10-09 07:00:27'),(57,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:11:19'),(58,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:11:19'),(59,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:11:37'),(60,NULL,'PAYMENT_INITIATED_PENDING','donations',13,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-626F72\",\"order_id\":\"order_vyjwutp7wizot5\",\"amount\":1000}','2026-10-09 07:11:55'),(61,NULL,'DONATION_EMAILS_DISPATCHED','donations',13,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:12:30'),(62,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',13,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_TloUrwxUlJDY6i\",\"amount\":\"1000.00\",\"reference\":\"DN-20261009-626F72\"}','2026-10-09 07:12:30'),(63,NULL,'DONOR_WELCOME_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:12:37'),(64,NULL,'DONOR_WELCOME_TRIGGERED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\",\"first_time\":false,\"mail_sent\":true}','2026-10-09 07:12:37'),(65,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:18:07'),(66,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:18:07'),(67,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:18:17'),(68,NULL,'PAYMENT_INITIATED_PENDING','donations',14,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261009-C373D0\",\"order_id\":\"order_9juouyprgiquw6\",\"amount\":1000}','2026-10-09 07:18:31'),(69,NULL,'DONATION_EMAILS_DISPATCHED','donations',14,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-09 07:19:09'),(70,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',14,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_TlobqZgIHJIx23\",\"amount\":\"1000.00\",\"reference\":\"DN-20261009-C373D0\"}','2026-10-09 07:19:09'),(71,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-10 00:37:47'),(72,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-10 00:37:47'),(73,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-10 00:38:13'),(74,NULL,'PAYMENT_INITIATED_PENDING','donations',15,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"reference\":\"DN-20261010-19254E\",\"order_id\":\"order_6yyok0v5j4ppwc\",\"amount\":1000}','2026-10-10 00:38:39'),(75,NULL,'DONATION_EMAILS_DISPATCHED','donations',15,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-10 00:39:39'),(76,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',15,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0','{\"payment_id\":\"pay_Tm6Kmv5N5t9pY3\",\"amount\":\"1000.00\",\"reference\":\"DN-20261010-19254E\"}','2026-10-10 00:39:39'),(77,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:50:03'),(78,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:50:03'),(79,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:50:19'),(80,NULL,'PAYMENT_INITIATED_PENDING','donations',16,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"reference\":\"DN-20261012-0C1E65\",\"order_id\":\"order_wonxahqkgskjw4\",\"amount\":2500}','2026-10-12 01:50:30'),(81,NULL,'DONATION_EMAILS_DISPATCHED','donations',16,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:51:13'),(82,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',16,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"payment_id\":\"pay_TmucnKN7LGxYcg\",\"amount\":\"2500.00\",\"reference\":\"DN-20261012-0C1E65\"}','2026-10-12 01:51:13'),(83,NULL,'DONOR_OTP_MAIL_SENT','donors',1,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:56:51'),(84,NULL,'DONOR_OTP_GENERATED','donors',1,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:56:51'),(85,NULL,'DONOR_LOGIN_SUCCESS','donors',1,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:57:36'),(86,NULL,'PAYMENT_INITIATED_PENDING','donations',17,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"reference\":\"DN-20261012-673486\",\"order_id\":\"order_0ctnuhhrv3qaxq\",\"amount\":2500}','2026-10-12 01:58:07'),(87,NULL,'DONATION_EMAILS_DISPATCHED','donations',17,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"donor_email\":\"mrrashidsaikh0365@gmail.com\",\"admin_email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 01:59:00'),(88,NULL,'RAZORPAY_PAYMENT_VERIFIED','donations',17,'127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1','{\"payment_id\":\"pay_Tmul0UvjZbkY6G\",\"amount\":\"2500.00\",\"reference\":\"DN-20261012-673486\"}','2026-10-12 01:59:00'),(89,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','curl/8.21.0',NULL,'2026-10-12 04:10:54'),(90,NULL,'PASSWORD_RESET_MAIL_SENT','users',NULL,'127.0.0.1','Symfony','{\"email\":\"mrrashidsaikh0365@gmail.com\"}','2026-10-12 04:12:00'),(91,NULL,'PASSWORD_RESET_MAIL_SENT','users',NULL,'127.0.0.1','curl/8.21.0','{\"email\":\"admin@radiantfoundation.org\"}','2026-10-12 04:18:08'),(92,1,'PASSWORD_RESET_COMPLETED','users',1,'127.0.0.1','curl/8.21.0','{\"email\":\"admin@radiantfoundation.org\",\"ip\":\"127.0.0.1\"}','2026-10-12 04:23:52'),(93,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','curl/8.21.0',NULL,'2026-10-12 04:24:06'),(94,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 04:26:15'),(95,1,'RAZORPAY_SYNC_EXECUTED','donations',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0','{\"checked_count\":2,\"confirmed_count\":0,\"failed_count\":0,\"still_pending_count\":2,\"total_confirmed_amount\":0}','2026-10-12 04:26:34'),(96,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 04:43:36'),(97,1,'LOGOUT_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 04:45:22'),(98,1,'LOGIN_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 04:51:35'),(99,1,'LOGOUT_SUCCESS','users',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 05:10:52');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
INSERT INTO `cache` VALUES ('5c785c036466adea360111aa28563bfd556b5fba','i:1;',1791876892),('5c785c036466adea360111aa28563bfd556b5fba:timer','i:1791876892;',1791876892),('forgot-pwd:admin@radiantfoundation.org|127.0.0.1','i:3;',1791798714),('forgot-pwd:admin@radiantfoundation.org|127.0.0.1:timer','i:1791798714;',1791798714);
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `donations`
--

DROP TABLE IF EXISTS `donations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `donations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `donor_id` bigint(20) unsigned NOT NULL,
  `reference` varchar(30) NOT NULL COMMENT 'Format: DN-YYYYMMDD-XXXXXX',
  `amount` int(10) unsigned NOT NULL COMMENT 'Amount in INR (whole rupees, ???100??????10,00,000)',
  `currency` varchar(10) NOT NULL DEFAULT 'INR',
  `designation` enum('education','health','livelihoods','environment') NOT NULL DEFAULT 'education',
  `wants_80g` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1 = donor wants 80G tax receipt',
  `pan_masked` varchar(20) DEFAULT NULL COMMENT 'Only last 4 chars stored: ??????????????????ABCD1. Full PAN never stored.',
  `donor_address` text DEFAULT NULL,
  `is_indian_citizen` tinyint(1) NOT NULL DEFAULT 1,
  `consent_updates` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'Opted-in for email updates',
  `payment_status` varchar(50) NOT NULL DEFAULT 'pledged',
  `payment_method` varchar(50) NOT NULL DEFAULT 'razorpay',
  `transaction_id` varchar(100) DEFAULT NULL,
  `receipt_number` varchar(50) DEFAULT NULL,
  `verified_by` bigint(20) unsigned DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `admin_notes` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(500) DEFAULT NULL,
  `receipt_sent_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `donations_reference_unique` (`reference`),
  KEY `donations_designation_idx` (`designation`),
  KEY `donations_created_at_idx` (`created_at`),
  KEY `donations_wants_80g_idx` (`wants_80g`),
  KEY `fk_donations_verified_by` (`verified_by`),
  KEY `idx_donations_donor_id` (`donor_id`),
  KEY `idx_donations_status_created` (`payment_status`,`created_at`),
  KEY `idx_donations_designation_status` (`designation`,`payment_status`),
  CONSTRAINT `fk_donations_donor_id` FOREIGN KEY (`donor_id`) REFERENCES `donors` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_donations_verified_by` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Donation pledges submitted via the website donate form';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `donations`
--

LOCK TABLES `donations` WRITE;
/*!40000 ALTER TABLE `donations` DISABLE KEYS */;
INSERT INTO `donations` VALUES (1,1,'DN-20261008-LIVE01',2500,'INR','education',1,'••••••891A',NULL,1,0,'verified','razorpay','pay_test_live_verify_001','RCPT-2026-0001',NULL,'2026-10-08 02:14:00',NULL,NULL,NULL,NULL,'2026-10-08 02:14:00','2026-10-13 11:16:55'),(3,1,'DN-1791445562-606',2500,'INR','education',1,'••••••891A',NULL,1,0,'verified','razorpay','pay_test_live_verify_001','RCPT-2026-0001',NULL,'2026-10-08 02:16:02',NULL,NULL,NULL,NULL,'2026-10-08 02:16:02','2026-10-13 11:16:55'),(6,1,'DN-20261008-E54498',1000,'INR','education',1,'••••••343J','Mohannagar',1,1,'failed','razorpay','order_gatxvv1dzftlko',NULL,NULL,NULL,'Payment Declined/Failed: Your payment has been cancelled. Try again or complete the payment later. [Code: BAD_REQUEST_ERROR]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-08 02:56:19','2026-10-13 11:16:55'),(7,1,'DN-20261009-D7DF70',1000,'INR','education',1,'••••••343J','Mohannagar',1,1,'verified','razorpay','pay_TlnJcT4OaHDg4k','RCPT-2026-00007',NULL,'2026-10-09 06:03:15','Payment verified via Razorpay Checkout. Payment ID: pay_TlnJcT4OaHDg4k','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:02:30','2026-10-13 11:16:55'),(8,1,'DN-20261009-C967EB',2500,'INR','health',1,'••••••343J','Mohannagar',1,1,'verified','razorpay','pay_TlnMl3kcFvSItu','RCPT-2026-00008',NULL,'2026-10-09 06:06:02','Payment verified via Razorpay Checkout. Payment ID: pay_TlnMl3kcFvSItu','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:05:33','2026-10-13 11:16:55'),(9,1,'DN-20261009-8DDEFD',2500,'INR','livelihoods',1,'••••••343J','Mohannagar',1,1,'verified','razorpay','pay_Tlo1svabwRKtt5','RCPT-2026-00009',NULL,'2026-10-09 06:44:58','Payment verified via Razorpay Checkout. Payment ID: pay_Tlo1svabwRKtt5','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:44:27','2026-10-13 11:16:55'),(10,1,'DN-20261009-442CF2',1000,'INR','environment',1,'••••••234F','Mohannagar, Darbhanga, Bihar - 847103',1,0,'pending','razorpay','order_dd3c4yt1ex9njy',NULL,NULL,NULL,'Payment initiated by donor via Razorpay Checkout. Order: order_dd3c4yt1ex9njy','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:49:02','2026-10-13 11:16:55'),(11,1,'DN-20261009-0AED0A',1000,'INR','education',1,'••••••234F','Mohannagar, Darbhanga, Bihar - 847103',1,0,'pending','razorpay','order_jyiipky20lus56',NULL,NULL,NULL,'Payment initiated by donor via Razorpay Checkout. Order: order_jyiipky20lus56','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:52:49','2026-10-13 11:16:55'),(12,1,'DN-20261009-4EB9CC',1000,'INR','health',1,'••••••343J','Mohannagar, Darbhanga, Bihar - 847103',1,1,'verified','razorpay','pay_TloHzOcx3DgSQD','RCPT-2026-00012',NULL,'2026-10-09 07:00:15','Payment verified via Razorpay Checkout. Payment ID: pay_TloHzOcx3DgSQD','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 06:59:43','2026-10-13 11:16:55'),(13,1,'DN-20261009-626F72',1000,'INR','livelihoods',1,'••••••343J','Mohannagar, Darbhanga, Bihar - 847103',1,1,'verified','razorpay','pay_TloUrwxUlJDY6i','RCPT-2026-00013',NULL,'2026-10-09 07:12:23','Payment verified via Razorpay Checkout. Payment ID: pay_TloUrwxUlJDY6i','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 07:11:55','2026-10-13 11:16:55'),(14,1,'DN-20261009-C373D0',1000,'INR','environment',1,'••••••343J','Mohannagar, Darbhanga, Bihar - 847103',1,1,'verified','razorpay','pay_TlobqZgIHJIx23','RCPT-2026-00014',NULL,'2026-10-09 07:19:01','Payment verified via Razorpay Checkout. Payment ID: pay_TlobqZgIHJIx23','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-09 07:18:31','2026-10-13 11:16:55'),(15,1,'DN-20261010-19254E',1000,'INR','education',1,'••••••343J','Mohannagar, Darbhanga, Bihar - 847103',1,1,'verified','razorpay','pay_Tm6Kmv5N5t9pY3','RCPT-2026-00015',NULL,'2026-10-10 00:39:23','Payment verified via Razorpay Checkout. Payment ID: pay_Tm6Kmv5N5t9pY3','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36 Edg/154.0.0.0',NULL,'2026-10-10 00:38:39','2026-10-13 11:16:55'),(16,1,'DN-20261012-0C1E65',2500,'INR','health',1,'••••••234F','Mohannagar, Darbhanga, Bihar - 847103',1,0,'verified','razorpay','pay_TmucnKN7LGxYcg','RCPT-2026-00016',NULL,'2026-10-12 01:51:02','Payment verified via Razorpay Checkout. Payment ID: pay_TmucnKN7LGxYcg','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',NULL,'2026-10-12 01:50:30','2026-10-13 11:16:55'),(17,1,'DN-20261012-673486',2500,'INR','education',1,'••••••343J','Mohannagar, Darbhanga, Bihar - 847103',1,0,'verified','razorpay','pay_Tmul0UvjZbkY6G','RCPT-2026-00017',NULL,'2026-10-12 01:58:50','Payment verified via Razorpay Checkout. Payment ID: pay_Tmul0UvjZbkY6G','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',NULL,'2026-10-12 01:58:07','2026-10-13 11:16:55');
/*!40000 ALTER TABLE `donations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `donors`
--

DROP TABLE IF EXISTS `donors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `donors` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `pan` varchar(20) DEFAULT NULL,
  `pan_masked` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `otp_code` varchar(255) DEFAULT NULL,
  `otp_expires_at` timestamp NULL DEFAULT NULL,
  `welcome_email_sent_at` timestamp NULL DEFAULT NULL,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_donor_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `donors`
--

LOCK TABLES `donors` WRITE;
/*!40000 ALTER TABLE `donors` DISABLE KEYS */;
INSERT INTO `donors` VALUES (1,'Md Rashid Shaikh','mrrashidsaikh0365@gmail.com','+919771648972','ABCDE1234F','••••••234F','Mohannagar, Darbhanga, Bihar - 847103',NULL,NULL,'2026-10-09 07:12:32','2026-10-12 01:57:36','2026-10-09 05:35:59','2026-10-12 01:57:36'),(2,'Aman Sharma','firsttimevisitor999@example.com',NULL,NULL,NULL,NULL,NULL,NULL,'2026-10-09 05:58:22',NULL,'2026-10-09 05:58:22','2026-10-09 05:58:22');
/*!40000 ALTER TABLE `donors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enquiries`
--

DROP TABLE IF EXISTS `enquiries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enquiries` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `donor_id` bigint(20) unsigned DEFAULT NULL,
  `type` enum('general','volunteer','partner','csr') NOT NULL COMMENT 'general=General question, volunteer=Volunteer, partner=Partnership, csr=CSR funding',
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `message` text NOT NULL,
  `status` enum('new','read','replied','archived') NOT NULL DEFAULT 'new',
  `ip_address` varchar(45) DEFAULT NULL COMMENT 'Stored for spam/abuse tracking only',
  `user_agent` varchar(500) DEFAULT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `replied_at` timestamp NULL DEFAULT NULL,
  `replied_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `enquiries_status_idx` (`status`),
  KEY `enquiries_type_idx` (`type`),
  KEY `enquiries_created_at_idx` (`created_at`),
  KEY `enquiries_email_idx` (`email`),
  KEY `enquiries_status_created_idx` (`status`,`created_at`),
  KEY `fk_enquiries_replied_by` (`replied_by`),
  KEY `idx_enquiries_donor_id` (`donor_id`),
  CONSTRAINT `fk_enquiries_donor_id` FOREIGN KEY (`donor_id`) REFERENCES `donors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enquiries_replied_by` FOREIGN KEY (`replied_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Contact / enquiry form submissions from the public website';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquiries`
--

LOCK TABLES `enquiries` WRITE;
/*!40000 ALTER TABLE `enquiries` DISABLE KEYS */;
/*!40000 ALTER TABLE `enquiries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `personal_access_tokens`
--

DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` varchar(255) NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `personal_access_tokens`
--

LOCK TABLES `personal_access_tokens` WRITE;
/*!40000 ALTER TABLE `personal_access_tokens` DISABLE KEYS */;
INSERT INTO `personal_access_tokens` VALUES (5,'App\\Models\\User',1,'admin-command-center','b869bfbc3eeca71ba3b929a9c8f60b50ba539abc4674ce606f57bb2249cd5dab','[\"admin:*\"]',NULL,NULL,'2026-10-12 04:24:06','2026-10-12 04:24:06'),(6,'App\\Models\\User',1,'admin-command-center','7cf2c19b79a9fbf5091b0c0142a81343cf10f1d765d69adf27a71f76cec526c6','[\"admin:*\"]','2026-10-12 04:26:37',NULL,'2026-10-12 04:26:15','2026-10-12 04:26:37');
/*!40000 ALTER TABLE `personal_access_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES ('TFI5qVnyzX6DKXMjiKLOIlej8yBZWgNSUoD5w3Ap',NULL,'::1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444','YTozOntzOjY6Il90b2tlbiI7czo0MDoiejVLMnNZd3NUUXZyZTZaa2REcHJNd0tCSUp4b3k4OXhLczQzbkkxTyI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NDM6Imh0dHA6Ly9sb2NhbGhvc3QvaG9wZS9hcGlzL3B1YmxpYy9pbmRleC5waHAiO3M6NToicm91dGUiO047fXM6NjoiX2ZsYXNoIjthOjI6e3M6Mzoib2xkIjthOjA6e31zOjM6Im5ldyI7YTowOnt9fX0=',1791431882);
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `site_stats`
--

DROP TABLE IF EXISTS `site_stats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `site_stats` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `stat_key` varchar(60) NOT NULL,
  `stat_value` bigint(20) NOT NULL DEFAULT 0,
  `last_updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `site_stats_key_unique` (`stat_key`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `site_stats`
--

LOCK TABLES `site_stats` WRITE;
/*!40000 ALTER TABLE `site_stats` DISABLE KEYS */;
INSERT INTO `site_stats` VALUES (1,'total_visitors',12480,'2026-10-08 07:44:53'),(2,'total_donations_amount',3862500,'2026-10-12 01:58:50'),(3,'total_donations_count',412,'2026-10-08 07:44:53'),(4,'total_enquiries_count',89,'2026-10-08 07:44:53');
/*!40000 ALTER TABLE `site_stats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('super_admin','admin') NOT NULL DEFAULT 'admin',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `last_login_ip` varchar(45) DEFAULT NULL COMMENT 'IPv4 or IPv6',
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  KEY `users_role_idx` (`role`),
  KEY `users_last_login_at_idx` (`last_login_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Admin-only user accounts. Public donors/visitors are NOT stored here.';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Super Admin','admin@radiantfoundation.org','$2y$12$rU8XhOmEahJZ4D4gUuht3etLoS9Q86guqVJLXETCHn.2VRVw6lm1y','super_admin',1,'2026-10-12 04:51:35','127.0.0.1',NULL,'2026-10-08 03:52:18','2026-10-12 04:51:35');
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

-- Dump completed on 2026-10-13 16:59:04
