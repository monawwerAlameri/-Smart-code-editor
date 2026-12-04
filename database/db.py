"""
KODEX Studio - Database Layer (MySQL / MAMP via PyMySQL)
"""

import os
import logging
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_BASE_DIR, ".env"), override=True)

logger = logging.getLogger("KODEX.db")

try:
    import pymysql
    import pymysql.cursors
    _HAS_PYMYSQL = True
except ImportError:
    _HAS_PYMYSQL = False
    logger.error(
        "PyMySQL is not installed. Run: pip install PyMySQL"
    )

DB_AVAILABLE = False


def _clean_env(key: str, default: str) -> str:
    val = os.environ.get(key)
    if val is None or val == "":
        return default
    return val.strip().strip('"').strip("'")


def _get_conn(include_db: bool = True):
    kwargs = dict(
        host=_clean_env("DB_HOST", "127.0.0.1"),
        port=int(_clean_env("DB_PORT", "8889")),
        user=_clean_env("DB_USER", "root"),
        password=_clean_env("DB_PASSWORD", "root"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )
    if include_db:
        kwargs["database"] = _clean_env("DB_NAME", "codementor")
    return pymysql.connect(**kwargs)


def get_db():
    return _get_conn()


def query(sql, args=None):
    try:
        conn = get_db()
    except Exception as e:
        logger.error(f"DB connection failed: {e}")
        return []
    try:
        with conn.cursor() as cur:
            cur.execute(sql, args or ())
            return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()


execute_query = query


def execute(sql, args=None):
    try:
        conn = get_db()
    except Exception as e:
        logger.error(f"DB connection failed: {e}")
        return 0
    try:
        with conn.cursor() as cur:
            cur.execute(sql, args or ())
            conn.commit()
            return cur.lastrowid or 0
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def execute_no_return(sql, args=None):
    try:
        conn = get_db()
    except Exception as e:
        logger.error(f"DB connection failed: {e}")
        return
    try:
        with conn.cursor() as cur:
            cur.execute(sql, args or ())
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    global DB_AVAILABLE
    if not _HAS_PYMYSQL:
        logger.error("PyMySQL is not installed — database unavailable.")
        DB_AVAILABLE = False
        return False

    db_name = _clean_env("DB_NAME", "codementor")

    try:
        # Ensure target database exists on MAMP MySQL server
        server_conn = _get_conn(include_db=False)
        with server_conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        server_conn.commit()
        server_conn.close()

        conn = _get_conn(include_db=True)
        _create_tables(conn)
        _seed_data(conn)
        _ensure_demo_accounts(conn)
        conn.close()
        DB_AVAILABLE = True
        logger.info(f"MAMP MySQL database '{db_name}' connected on port {_clean_env('DB_PORT', '8889')} and initialized.")
        return True
    except Exception as exc:
        logger.error(f"Cannot connect to MAMP MySQL: {exc}")
        DB_AVAILABLE = False
        return False


def _create_tables(conn):
    with conn.cursor() as cur:
        cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(100) NOT NULL DEFAULT '',
            username VARCHAR(50) NOT NULL UNIQUE,
            email VARCHAR(100) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            avatar_url VARCHAR(255),
            bio TEXT,
            role VARCHAR(20) DEFAULT 'student',
            points INT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS challenges (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            description TEXT NOT NULL,
            difficulty VARCHAR(20) NOT NULL DEFAULT 'easy',
            category VARCHAR(50) NOT NULL DEFAULT 'General',
            starter_code TEXT,
            test_cases TEXT,
            points INT DEFAULT 10,
            acceptance_rate DECIMAL(5,2) DEFAULT 0.00,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS courses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            description TEXT NOT NULL,
            level VARCHAR(20) NOT NULL DEFAULT 'beginner',
            category VARCHAR(50) NOT NULL DEFAULT 'General',
            instructor_id INT,
            thumbnail_url VARCHAR(255),
            price DECIMAL(10,2) DEFAULT 0.00,
            rating DECIMAL(3,2) DEFAULT 0.00,
            students_count INT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            duration_hours DECIMAL(5,1) DEFAULT 0.0,
            FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS enrollments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            course_id INT NOT NULL,
            enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            progress_percentage INT DEFAULT 0,
            completed_at DATETIME,
            UNIQUE KEY unique_enrollment (user_id, course_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS modules (
            id INT AUTO_INCREMENT PRIMARY KEY,
            course_id INT NOT NULL,
            title VARCHAR(150) NOT NULL,
            order_index INT NOT NULL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS lessons (
            id INT AUTO_INCREMENT PRIMARY KEY,
            module_id INT NOT NULL,
            title VARCHAR(150) NOT NULL,
            content TEXT,
            video_url VARCHAR(255),
            duration_minutes INT DEFAULT 0,
            order_index INT NOT NULL DEFAULT 0,
            type VARCHAR(20) DEFAULT 'video',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS notifications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            type VARCHAR(20) NOT NULL DEFAULT 'info',
            title VARCHAR(100) NOT NULL,
            message TEXT NOT NULL,
            is_read TINYINT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS submissions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            challenge_id INT NOT NULL,
            code TEXT NOT NULL,
            language VARCHAR(20) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            execution_time_ms INT,
            memory_usage_kb INT,
            submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        # ── Add output & review columns to submissions (migration-safe) ──
        for col_name, col_def in [
            ("output", "TEXT DEFAULT NULL"),
            ("review_status", "VARCHAR(20) DEFAULT NULL"),
            ("reviewed_by", "INT DEFAULT NULL"),
            ("reviewed_at", "DATETIME DEFAULT NULL"),
            ("reviewer_notes", "TEXT DEFAULT NULL"),
            ("points_awarded", "INT DEFAULT 0"),
        ]:
            try:
                cur.execute(
                    "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS "
                    "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'submissions' AND COLUMN_NAME = %s",
                    (col_name,)
                )
                if cur.fetchone()["cnt"] == 0:
                    cur.execute(f"ALTER TABLE submissions ADD COLUMN {col_name} {col_def}")
            except Exception:
                pass

        cur.execute("""
        CREATE TABLE IF NOT EXISTS certificates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            total_challenges INT DEFAULT 0,
            total_points INT DEFAULT 0,
            issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY unique_cert (user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL,
            subject VARCHAR(200) NOT NULL DEFAULT 'General Inquiry',
            message TEXT NOT NULL,
            is_read TINYINT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS user_progress (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            lesson_id INT NOT NULL,
            completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY unique_progress (user_id, lesson_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS user_activity (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            activity_date DATE NOT NULL,
            activity_count INT DEFAULT 1,
            activity_type VARCHAR(30) DEFAULT 'coding',
            UNIQUE KEY unique_activity (user_id, activity_date),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS user_achievements (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            achievement_key VARCHAR(50) NOT NULL,
            unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_new TINYINT DEFAULT 1,
            UNIQUE KEY unique_achievement (user_id, achievement_key),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS user_streaks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            current_streak INT DEFAULT 0,
            longest_streak INT DEFAULT 0,
            last_active_date DATE,
            UNIQUE KEY unique_streak (user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """)
    conn.commit()


def _seed_data(conn):
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS cnt FROM users")
        if cur.fetchone()["cnt"] > 0:
            return

        cur.execute("""
        INSERT INTO users (full_name, username, email, password, role, points) VALUES
        ('John Doe', 'john_doe', 'john@example.com', 'password123', 'student', 1250),
        ('Jane Smith', 'jane_dev', 'jane@example.com', 'password123', 'instructor', 5000),
        ('Admin User', 'admin', 'admin@codementor.com', 'admin123', 'admin', 0)
        """)

        cur.execute("""
        INSERT INTO challenges (title, description, difficulty, category, points, acceptance_rate) VALUES
        ('Two Sum Problem', 'Given an array of integers and a target sum, return indices of two numbers that add up to the target.', 'easy', 'Arrays', 10, 92.00),
        ('Reverse Linked List', 'Given the head of a singly linked list, reverse the list, and return the reversed list.', 'medium', 'Data Structures', 20, 75.50),
        ('Valid Palindrome', 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.', 'easy', 'Strings', 10, 88.00)
        """)

        cur.execute("""
        INSERT INTO courses (title, description, level, category, instructor_id, price, rating, students_count) VALUES
        ('Python Fundamentals', 'Master Python from basics to advanced. Learn data structures, OOP, file handling, and more.', 'beginner', 'Algorithms', 2, 0.00, 4.90, 15000),
        ('JavaScript Mastery', 'Deep dive into modern JavaScript, ES6+, async programming, DOM manipulation, and frameworks.', 'intermediate', 'Web Development', 2, 0.00, 4.80, 12000),
        ('Advanced C++ Programming', 'Learn memory management, pointers, and high-performance computing with C++.', 'advanced', 'Algorithms', 2, 0.00, 4.70, 8500)
        """)

        cur.execute("""
        INSERT INTO modules (course_id, title, order_index) VALUES
        (1, 'Introduction to Python', 1),
        (1, 'Control Flow and Loops', 2),
        (1, 'Functions and Modules', 3),
        (2, 'JS Basics & Variables', 1),
        (2, 'DOM Manipulation', 2)
        """)

        cur.execute("""
        INSERT INTO lessons (module_id, title, duration_minutes, type) VALUES
        (1, 'Setting up your Environment', 10, 'video'),
        (1, 'Your First Python Script', 15, 'coding'),
        (2, 'If/Else Statements', 12, 'video'),
        (2, 'For and While Loops', 20, 'coding'),
        (4, 'Variables and Data Types', 8, 'video')
        """)

        cur.execute("""
        INSERT INTO enrollments (user_id, course_id, progress_percentage) VALUES
        (1, 1, 45),
        (1, 2, 10)
        """)

        cur.execute("""
        INSERT INTO notifications (user_id, type, title, message, is_read) VALUES
        (1, 'achievement', 'New Badge Unlocked!', 'You have earned the "Python Novice" badge for completing 5 lessons.', 0),
        (1, 'info', 'Welcome to KODEX Studio', 'Thanks for joining our platform. Start your first course today!', 1)
        """)

        cur.execute("""
        INSERT INTO submissions (user_id, challenge_id, code, language, status, execution_time_ms, memory_usage_kb) VALUES
        (1, 1, 'def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        if target - num in seen:\n            return [seen[target - num], i]\n        seen[num] = i', 'python', 'accepted', 45, 14200),
        (1, 2, 'function reverseList(head) { ... }', 'javascript', 'wrong_answer', NULL, NULL)
        """)

        cur.execute("""
        INSERT INTO user_progress (user_id, lesson_id) VALUES
        (1, 1),
        (1, 2)
        """)

        import datetime, random
        today = datetime.date.today()
        for i in range(180):
            d = today - datetime.timedelta(days=i)
            count = random.choice([0, 0, 0, 1, 1, 2, 3, 4, 5, 7, 10, 12])
            if count > 0:
                cur.execute(
                    "INSERT INTO user_activity (user_id, activity_date, activity_count) VALUES (%s, %s, %s)",
                    (1, d, count)
                )

        cur.execute("""
        INSERT INTO user_achievements (user_id, achievement_key, is_new) VALUES
        (1, 'first_login', 0),
        (1, 'first_submission', 0),
        (1, 'first_course', 0),
        (1, 'streak_3', 0),
        (1, 'social_butterfly', 1),
        (1, 'helper', 0)
        """)

        cur.execute("""
        INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_active_date) VALUES
        (1, 5, 12, CURDATE())
        """)

    conn.commit()
    logger.info("Seed data inserted successfully.")


def _ensure_demo_accounts(conn):
    """Idempotently guarantee demo accounts exist for Student, Teacher (Instructor), and Admin."""
    demo_users = [
        ("Demo Student", "student_demo", "student@kodex.studio", "student123", "student", 1250, "Student exploring Python & Algorithms on KODEX Studio."),
        ("Demo Teacher", "teacher_demo", "teacher@kodex.studio", "teacher123", "instructor", 5000, "Senior Software Engineering Instructor at KODEX Studio."),
        ("Demo Admin",   "admin_demo",   "admin@kodex.studio",   "admin123",   "admin",      1000, "Platform Administrator for KODEX Studio."),
    ]
    with conn.cursor() as cur:
        created_student_id = None
        for full_name, username, email, raw_pw, role, points, bio in demo_users:
            cur.execute(
                "SELECT id FROM users WHERE email = %s OR username = %s LIMIT 1",
                (email, username),
            )
            row = cur.fetchone()
            if not row:
                hashed_pw = generate_password_hash(raw_pw, method="pbkdf2:sha256:600000")
                cur.execute(
                    "INSERT INTO users (full_name, username, email, password, role, points, bio) "
                    "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    (full_name, username, email, hashed_pw, role, points, bio),
                )
                uid = cur.lastrowid
                cur.execute(
                    "INSERT INTO notifications (user_id, type, title, message, is_read) VALUES "
                    "(%s, 'info', 'Welcome to KODEX Studio!', %s, 0)",
                    (uid, f"Your demo {role} account is ready to use."),
                )
                if role == "student":
                    created_student_id = uid

        if created_student_id:
            cur.execute("SELECT id FROM courses ORDER BY id ASC LIMIT 2")
            course_rows = cur.fetchall()
            for idx, c in enumerate(course_rows):
                prog = 45 if idx == 0 else 15
                cur.execute(
                    "INSERT IGNORE INTO enrollments (user_id, course_id, progress_percentage) VALUES (%s, %s, %s)",
                    (created_student_id, c["id"], prog),
                )
            cur.execute(
                "INSERT IGNORE INTO user_streaks (user_id, current_streak, longest_streak, last_active_date) "
                "VALUES (%s, 5, 12, CURDATE())",
                (created_student_id,),
            )
    conn.commit()
