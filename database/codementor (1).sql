-- phpMyAdmin SQL Dump
-- version 5.1.2
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Mar 28, 2026 at 10:03 PM
-- Server version: 5.7.24
-- PHP Version: 8.3.1

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `codementor`
--

-- --------------------------------------------------------

--
-- Table structure for table `challenges`
--

CREATE TABLE `challenges` (
  `id` int(11) NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `difficulty` enum('easy','medium','hard','expert') COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `starter_code` text COLLATE utf8mb4_unicode_ci,
  `test_cases` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
  `points` int(11) DEFAULT '10',
  `acceptance_rate` decimal(5,2) DEFAULT '0.00',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `challenges`
--

INSERT INTO `challenges` (`id`, `title`, `description`, `difficulty`, `category`, `starter_code`, `test_cases`, `points`, `acceptance_rate`, `created_at`) VALUES
(1, 'Two Sum Problem', 'Given an array of integers and a target sum, return indices of two numbers that add up to the target.', 'easy', 'Arrays', NULL, NULL, 10, '92.00', '2026-02-20 00:56:37'),
(2, 'Reverse Linked List', 'Given the head of a singly linked list, reverse the list, and return the reversed list.', 'medium', 'Data Structures', NULL, NULL, 20, '75.50', '2026-02-20 00:56:37'),
(3, 'Valid Palindrome', 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.', 'easy', 'Strings', NULL, NULL, 10, '88.00', '2026-02-20 00:56:37');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int(11) NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General Inquiry',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `subject`, `message`, `is_read`, `created_at`) VALUES
(1, 'Layan Al-Tuwaijri', 'Abdulkarim@gmail.com', 'sjksj', 'kjjkjk', 0, '2026-02-23 22:13:05');

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` int(11) NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `level` enum('beginner','intermediate','advanced') COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `instructor_id` int(11) NOT NULL,
  `thumbnail_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price` decimal(10,2) DEFAULT '0.00',
  `rating` decimal(3,2) DEFAULT '0.00',
  `students_count` int(11) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `duration_hours` decimal(5,1) DEFAULT '0.0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `title`, `description`, `level`, `category`, `instructor_id`, `thumbnail_url`, `price`, `rating`, `students_count`, `created_at`, `updated_at`, `duration_hours`) VALUES
(1, 'Python Fundamentals', 'Master Python from basics to advanced. Learn data structures, OOP, file handling, and more.', 'beginner', 'Algorithms', 2, NULL, '0.00', '4.90', 15000, '2026-02-20 00:56:37', '2026-02-20 00:56:37', '0.0'),
(2, 'JavaScript Mastery', 'Deep dive into modern JavaScript, ES6+, async programming, DOM manipulation, and frameworks.', 'intermediate', 'Web Development', 2, NULL, '0.00', '4.80', 12000, '2026-02-20 00:56:37', '2026-02-20 00:56:37', '0.0'),
(3, 'Advanced C++ Programming', 'Learn memory management, pointers, and high-performance computing with C++.', 'advanced', 'Algorithms', 2, NULL, '0.00', '4.70', 8500, '2026-02-20 00:56:37', '2026-02-20 00:56:37', '0.0'),
(4, 'python1000', 'python1000wikj sjksnss', 'beginner', 'web', 7, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTNU3L38lCNcp1BjEIx6JCOyjEStNTtyQcbTg&s', '90.00', '0.00', 0, '2026-02-23 21:40:13', '2026-02-23 21:40:13', '9.0');

-- --------------------------------------------------------

--
-- Table structure for table `enrollments`
--

CREATE TABLE `enrollments` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `enrolled_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `progress_percentage` int(11) DEFAULT '0',
  `completed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `enrollments`
--

INSERT INTO `enrollments` (`id`, `user_id`, `course_id`, `enrolled_at`, `progress_percentage`, `completed_at`) VALUES
(1, 1, 1, '2026-02-20 00:56:37', 45, NULL),
(2, 1, 2, '2026-02-20 00:56:37', 10, NULL),
(3, 7, 4, '2026-02-23 21:40:38', 0, NULL),
(4, 10, 4, '2026-03-24 06:52:07', 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `lessons`
--

CREATE TABLE `lessons` (
  `id` int(11) NOT NULL,
  `module_id` int(11) NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci,
  `video_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duration_minutes` int(11) DEFAULT '0',
  `order_index` int(11) NOT NULL DEFAULT '0',
  `type` enum('video','article','quiz','coding') COLLATE utf8mb4_unicode_ci DEFAULT 'video',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `lessons`
--

INSERT INTO `lessons` (`id`, `module_id`, `title`, `content`, `video_url`, `duration_minutes`, `order_index`, `type`, `created_at`) VALUES
(1, 1, 'Setting up your Environment', NULL, NULL, 10, 0, 'video', '2026-02-20 00:56:37'),
(2, 1, 'Your First Python Script', NULL, NULL, 15, 0, 'coding', '2026-02-20 00:56:37'),
(3, 2, 'If/Else Statements', NULL, NULL, 12, 0, 'video', '2026-02-20 00:56:37'),
(4, 2, 'For and While Loops', NULL, NULL, 20, 0, 'coding', '2026-02-20 00:56:37'),
(5, 4, 'Variables and Data Types', NULL, NULL, 8, 0, 'video', '2026-02-20 00:56:37');

-- --------------------------------------------------------

--
-- Table structure for table `modules`
--

CREATE TABLE `modules` (
  `id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_index` int(11) NOT NULL DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `modules`
--

INSERT INTO `modules` (`id`, `course_id`, `title`, `order_index`, `created_at`) VALUES
(1, 1, 'Introduction to Python', 1, '2026-02-20 00:56:37'),
(2, 1, 'Control Flow and Loops', 2, '2026-02-20 00:56:37'),
(3, 1, 'Functions and Modules', 3, '2026-02-20 00:56:37'),
(4, 2, 'JS Basics & Variables', 1, '2026-02-20 00:56:37'),
(5, 2, 'DOM Manipulation', 2, '2026-02-20 00:56:37'),
(6, 4, 'python', 0, '2026-02-23 21:40:34');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `type` enum('info','success','warning','danger','achievement') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'info',
  `title` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `type`, `title`, `message`, `is_read`, `created_at`) VALUES
(1, 1, 'achievement', 'New Badge Unlocked!', 'You have earned the \"Python Novice\" badge for completing 5 lessons.', 0, '2026-02-20 00:56:37'),
(2, 1, 'info', 'Welcome to CodeMentor', 'Thanks for joining our platform. Start your first course today!', 1, '2026-02-20 00:56:37');

-- --------------------------------------------------------

--
-- Table structure for table `submissions`
--

CREATE TABLE `submissions` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `challenge_id` int(11) NOT NULL,
  `code` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `language` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('accepted','wrong_answer','runtime_error','pending') COLLATE utf8mb4_unicode_ci NOT NULL,
  `execution_time_ms` int(11) DEFAULT NULL,
  `memory_usage_kb` int(11) DEFAULT NULL,
  `submitted_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `submissions`
--

INSERT INTO `submissions` (`id`, `user_id`, `challenge_id`, `code`, `language`, `status`, `execution_time_ms`, `memory_usage_kb`, `submitted_at`) VALUES
(1, 1, 1, 'def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        if target - num in seen:\n            return [seen[target - num], i]\n        seen[num] = i', 'python', 'accepted', 45, 14200, '2026-02-20 00:56:37'),
(2, 1, 2, 'function reverseList(head) { ... }', 'javascript', 'wrong_answer', NULL, NULL, '2026-02-20 00:56:37');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `avatar_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bio` text COLLATE utf8mb4_unicode_ci,
  `role` enum('student','instructor','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'student',
  `points` int(11) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `username`, `email`, `password`, `avatar_url`, `bio`, `role`, `points`, `created_at`, `updated_at`) VALUES
(1, 'John Doe', 'john_doe', 'john@example.com', 'password123', NULL, NULL, 'student', 1250, '2026-02-20 00:56:37', '2026-02-20 00:56:37'),
(2, 'Jane Smith', 'jane_dev', 'jane@example.com', 'password123', NULL, NULL, 'instructor', 5000, '2026-02-20 00:56:37', '2026-02-20 00:56:37'),
(3, 'Admin User', 'admin', 'admin@codementor.com', 'admin123', NULL, NULL, 'admin', 0, '2026-02-20 00:56:37', '2026-02-20 00:56:37'),
(4, '', 'LAYAN445134', 'LAYAN445@GMAIL.COM', 'LAYAN445134', NULL, NULL, 'student', 0, '2026-02-20 05:17:42', '2026-02-20 05:17:42'),
(5, '', 'LAYA445134', 'LN445@GMAIL.COM', 'LN445@GMAIL.COM', NULL, NULL, 'student', 0, '2026-02-22 22:14:44', '2026-02-22 22:14:44'),
(6, '', 'lama445', 'lama444@GMAIL.COM', 'pbkdf2:sha256:600000$yXprDkcpuvwGEMyS$66f42a28762072896df49004b132f51d66a475be8a775e45d31e65ecf21e0921', NULL, NULL, 'student', 0, '2026-02-23 05:14:47', '2026-02-23 05:14:47'),
(7, '', 'alamrymnw1233', 'alamrymnw@gmail.com', 'pbkdf2:sha256:600000$1iM2rlhUSne0B3yZ$98eaf74bc25f6d3454301df05352a872d09e3018bb795a980f9b396f5ab27f2f', NULL, NULL, 'student', 0, '2026-02-23 21:01:21', '2026-02-23 21:01:21'),
(8, '', 'alamrymnw123334344556', 'alamrymnw6676@gmail.com', 'pbkdf2:sha256:600000$9QySO5ev38UcH5D1$1fec8043b61e801a4774bb29f0f94c3b44fa330da936674c86d479c3d81c2b67', NULL, NULL, 'student', 0, '2026-02-23 21:57:25', '2026-02-23 21:57:25'),
(9, '', 'a24542', 'alamr@gmail.com', 'pbkdf2:sha256:600000$QKpN80x7xcYZPUwu$7d6fce937488cb9408c30373b9ea0b0ac88fcee7d576a974d462e714d26f3f3d', NULL, NULL, 'student', 0, '2026-02-23 22:31:46', '2026-02-23 22:31:46'),
(10, '', 'Remas1234345', 'Remas@gmail.com', 'pbkdf2:sha256:600000$9XdXMymTufjNJPmJ$17b9c4ad9be3e5714c2b13e6219cf8187121241fa8a26c973fbb2be515b776bc', NULL, '', 'student', 0, '2026-03-24 01:46:59', '2026-03-24 06:44:18'),
(11, 'Remas', 'Remas12', 'Res@gmail.com', 'pbkdf2:sha256:600000$AQ3OvNf7toxA4dfK$50718605364f2aaa5fb5cff7102156bca25b80d25f45e3971919b60d500f7850', NULL, NULL, 'student', 0, '2026-03-24 05:49:27', '2026-03-24 05:49:27');

-- --------------------------------------------------------

--
-- Table structure for table `user_progress`
--

CREATE TABLE `user_progress` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `lesson_id` int(11) NOT NULL,
  `completed_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_progress`
--

INSERT INTO `user_progress` (`id`, `user_id`, `lesson_id`, `completed_at`) VALUES
(1, 1, 1, '2026-02-20 00:56:37'),
(2, 1, 2, '2026-02-20 00:56:37');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `challenges`
--
ALTER TABLE `challenges`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `instructor_id` (`instructor_id`);

--
-- Indexes for table `enrollments`
--
ALTER TABLE `enrollments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_enrollment` (`user_id`,`course_id`),
  ADD KEY `course_id` (`course_id`);

--
-- Indexes for table `lessons`
--
ALTER TABLE `lessons`
  ADD PRIMARY KEY (`id`),
  ADD KEY `module_id` (`module_id`);

--
-- Indexes for table `modules`
--
ALTER TABLE `modules`
  ADD PRIMARY KEY (`id`),
  ADD KEY `course_id` (`course_id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `submissions`
--
ALTER TABLE `submissions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `challenge_id` (`challenge_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `user_progress`
--
ALTER TABLE `user_progress`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_progress` (`user_id`,`lesson_id`),
  ADD KEY `lesson_id` (`lesson_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `challenges`
--
ALTER TABLE `challenges`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `enrollments`
--
ALTER TABLE `enrollments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `lessons`
--
ALTER TABLE `lessons`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `modules`
--
ALTER TABLE `modules`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `submissions`
--
ALTER TABLE `submissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `user_progress`
--
ALTER TABLE `user_progress`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `courses_ibfk_1` FOREIGN KEY (`instructor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `enrollments`
--
ALTER TABLE `enrollments`
  ADD CONSTRAINT `enrollments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `enrollments_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `lessons`
--
ALTER TABLE `lessons`
  ADD CONSTRAINT `lessons_ibfk_1` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `modules`
--
ALTER TABLE `modules`
  ADD CONSTRAINT `modules_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `submissions`
--
ALTER TABLE `submissions`
  ADD CONSTRAINT `submissions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `submissions_ibfk_2` FOREIGN KEY (`challenge_id`) REFERENCES `challenges` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_progress`
--
ALTER TABLE `user_progress`
  ADD CONSTRAINT `user_progress_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_progress_ibfk_2` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
