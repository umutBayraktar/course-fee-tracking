import * as SQLite from 'expo-sqlite';

export interface Student {
  id: number;
  name: string;
  phone: string;
  course_group: string;
  monthly_fee: number;
  private_lesson_fee: number;
  private_lesson_count: number;
  created_at: string;
}

export interface Payment {
  id: number;
  student_id: number;
  month: string;
  year: number;
  monthly_fee_paid: boolean;
  private_lesson_paid: boolean;
  payment_date: string | null;
  notes: string;
}

export interface CourseGroup {
  id: number;
  name: string;
  default_fee: number;
  description: string;
}

class DatabaseManager {
  private db: SQLite.SQLiteDatabase | null = null;

  async init() {
    this.db = await SQLite.openDatabaseAsync('course_center.db');
    await this.createTables();
    await this.insertDefaultData();
  }

  private async createTables() {
    if (!this.db) return;

    // Kurs grupları tablosu
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS course_groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        default_fee REAL DEFAULT 0,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Öğrenciler tablosu
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        course_group TEXT NOT NULL,
        monthly_fee REAL DEFAULT 0,
        private_lesson_fee REAL DEFAULT 0,
        private_lesson_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ödemeler tablosu
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        month TEXT NOT NULL,
        year INTEGER NOT NULL,
        monthly_fee_paid BOOLEAN DEFAULT 0,
        private_lesson_paid BOOLEAN DEFAULT 0,
        payment_date DATETIME,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
        UNIQUE(student_id, month, year)
      );
    `);
  }

  private async insertDefaultData() {
    if (!this.db) return;

    // Varsayılan kurs gruplarını ekle
    const defaultGroups = [
      { name: 'Wing Tsun Başlangıç', default_fee: 1000, description: 'Wing Tsun başlangıç seviyesi dersleri' },
      { name: 'Wing Tsun Orta', default_fee: 1200, description: 'Wing Tsun orta seviye dersleri' },
      { name: 'Wing Tsun İleri', default_fee: 1500, description: 'Wing Tsun ileri seviye dersleri' },
      { name: 'Escrima Başlangıç', default_fee: 1100, description: 'Escrima başlangıç seviyesi dersleri' },
      { name: 'Escrima İleri', default_fee: 1400, description: 'Escrima ileri seviye dersleri' },
    ];

    for (const group of defaultGroups) {
      await this.db.runAsync(
        'INSERT OR IGNORE INTO course_groups (name, default_fee, description) VALUES (?, ?, ?)',
        [group.name, group.default_fee, group.description]
      );
    }
  }

  async getStudents(): Promise<Student[]> {
    if (!this.db) return [];
    const result = await this.db.getAllAsync('SELECT * FROM students ORDER BY name');
    return result as Student[];
  }

  async addStudent(student: Omit<Student, 'id' | 'created_at'>): Promise<number> {
    if (!this.db) return 0;
    const result = await this.db.runAsync(
      'INSERT INTO students (name, phone, course_group, monthly_fee, private_lesson_fee, private_lesson_count) VALUES (?, ?, ?, ?, ?, ?)',
      [student.name, student.phone, student.course_group, student.monthly_fee, student.private_lesson_fee, student.private_lesson_count]
    );
    return result.lastInsertRowId;
  }

  async updateStudent(id: number, student: Partial<Student>): Promise<void> {
    if (!this.db) return;
    const fields = Object.keys(student).map(key => `${key} = ?`).join(', ');
    const values = Object.values(student);
    await this.db.runAsync(
      `UPDATE students SET ${fields} WHERE id = ?`,
      [...values, id]
    );
  }

  async deleteStudent(id: number): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync('DELETE FROM students WHERE id = ?', [id]);
  }

  async getCourseGroups(): Promise<CourseGroup[]> {
    if (!this.db) return [];
    const result = await this.db.getAllAsync('SELECT * FROM course_groups ORDER BY name');
    return result as CourseGroup[];
  }

  async addCourseGroup(group: Omit<CourseGroup, 'id'>): Promise<number> {
    if (!this.db) return 0;
    const result = await this.db.runAsync(
      'INSERT INTO course_groups (name, default_fee, description) VALUES (?, ?, ?)',
      [group.name, group.default_fee, group.description]
    );
    return result.lastInsertRowId;
  }

  async updateCourseGroup(id: number, group: Partial<CourseGroup>): Promise<void> {
    if (!this.db) return;
    const fields = Object.keys(group).map(key => `${key} = ?`).join(', ');
    const values = Object.values(group);
    await this.db.runAsync(
      `UPDATE course_groups SET ${fields} WHERE id = ?`,
      [...values, id]
    );
  }

  async deleteCourseGroup(id: number): Promise<void> {
    if (!this.db) return;
    
    // First check if there are any students using this course group
    const studentsUsingGroup = await this.db.getFirstAsync(
      'SELECT COUNT(*) as count FROM students WHERE course_group = (SELECT name FROM course_groups WHERE id = ?)',
      [id]
    );
    
    if (studentsUsingGroup && (studentsUsingGroup as any).count > 0) {
      throw new Error('Bu kurs grubunu kullanan öğrenciler var. Önce öğrencileri farklı gruplara taşıyın.');
    }
    
    await this.db.runAsync('DELETE FROM course_groups WHERE id = ?', [id]);
  }

  async getPayments(month?: string, year?: number): Promise<(Payment & { student_name: string })[]> {
    if (!this.db) return [];
    let query = `
      SELECT p.*, s.name as student_name 
      FROM payments p 
      JOIN students s ON p.student_id = s.id
    `;
    const params: any[] = [];

    if (month && year) {
      query += ' WHERE p.month = ? AND p.year = ?';
      params.push(month, year);
    }

    query += ' ORDER BY p.year DESC, p.month DESC, s.name';
    
    const result = await this.db.getAllAsync(query, params);
    return result as (Payment & { student_name: string })[];
  }

  async setPaymentStatus(studentId: number, month: string, year: number, type: 'monthly' | 'private', paid: boolean): Promise<void> {
    if (!this.db) return;
    
    // Önce kayıt var mı kontrol et
    const existing = await this.db.getFirstAsync(
      'SELECT id FROM payments WHERE student_id = ? AND month = ? AND year = ?',
      [studentId, month, year]
    );

    if (existing) {
      // Güncelle
      const field = type === 'monthly' ? 'monthly_fee_paid' : 'private_lesson_paid';
      await this.db.runAsync(
        `UPDATE payments SET ${field} = ?, payment_date = ? WHERE student_id = ? AND month = ? AND year = ?`,
        [paid ? 1 : 0, paid ? new Date().toISOString() : null, studentId, month, year]
      );
    } else {
      // Yeni kayıt oluştur
      const monthlyPaid = type === 'monthly' ? paid : false;
      const privatePaid = type === 'private' ? paid : false;
      await this.db.runAsync(
        'INSERT INTO payments (student_id, month, year, monthly_fee_paid, private_lesson_paid, payment_date) VALUES (?, ?, ?, ?, ?, ?)',
        [studentId, month, year, monthlyPaid ? 1 : 0, privatePaid ? 1 : 0, paid ? new Date().toISOString() : null]
      );
    }
  }

  async getMonthlyStats(month: string, year: number) {
    if (!this.db) return null;

    const stats = await this.db.getFirstAsync(`
      SELECT 
        COUNT(DISTINCT s.id) as total_students,
        SUM(CASE WHEN p.monthly_fee_paid = 1 THEN s.monthly_fee ELSE 0 END) as monthly_income,
        SUM(CASE WHEN p.private_lesson_paid = 1 THEN (s.private_lesson_fee * s.private_lesson_count) ELSE 0 END) as private_income,
        COUNT(CASE WHEN p.monthly_fee_paid = 1 THEN 1 END) as paid_monthly_count,
        COUNT(CASE WHEN p.private_lesson_paid = 1 THEN 1 END) as paid_private_count
      FROM students s
      LEFT JOIN payments p ON s.id = p.student_id AND p.month = ? AND p.year = ?
    `, [month, year]);

    return stats;
  }

  async getYearlyStats(year: number) {
    if (!this.db) return [];

    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];

    const yearlyStats = [];
    for (let i = 0; i < months.length; i++) {
      const monthStats = await this.getMonthlyStats(months[i], year);
      yearlyStats.push({
        month: months[i],
        monthIndex: i,
        ...(monthStats || {})
      });
    }

    return yearlyStats;
  }
}

export const dbManager = new DatabaseManager();