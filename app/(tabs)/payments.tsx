import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, X, Calendar, TrendingUp } from 'lucide-react-native';
import { dbManager, Student, Payment } from '@/database/database';

const MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

export default function PaymentsScreen() {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<(Payment & { student_name: string })[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[new Date().getMonth()]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyStats, setMonthlyStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [selectedMonth, selectedYear]);

  const loadData = async () => {
    try {
      const [studentsData, paymentsData, statsData] = await Promise.all([
        dbManager.getStudents(),
        dbManager.getPayments(selectedMonth, selectedYear),
        dbManager.getMonthlyStats(selectedMonth, selectedYear)
      ]);
      
      setStudents(studentsData);
      setPayments(paymentsData);
      setMonthlyStats(statsData);
    } catch (error) {
      console.error('Data loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const togglePayment = async (studentId: number, type: 'monthly' | 'private') => {
    try {
      const existingPayment = payments.find(p => p.student_id === studentId);
      const currentStatus = existingPayment 
        ? (type === 'monthly' ? existingPayment.monthly_fee_paid : existingPayment.private_lesson_paid)
        : false;
      
      await dbManager.setPaymentStatus(studentId, selectedMonth, selectedYear, type, !currentStatus);
      await loadData();
    } catch (error) {
      console.error('Toggle payment error:', error);
    }
  };

  const getStudentPaymentStatus = (studentId: number) => {
    const payment = payments.find(p => p.student_id === studentId);
    return {
      monthlyPaid: payment?.monthly_fee_paid || false,
      privatePaid: payment?.private_lesson_paid || false,
    };
  };

  const renderMonthSelector = () => (
    <View style={styles.monthSelector}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {MONTHS.map((month, index) => (
          <TouchableOpacity
            key={month}
            style={[
              styles.monthChip,
              selectedMonth === month && styles.monthChipSelected
            ]}
            onPress={() => setSelectedMonth(month)}
          >
            <Text style={[
              styles.monthChipText,
              selectedMonth === month && styles.monthChipTextSelected
            ]}>
              {month}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      <View style={styles.yearSelector}>
        <TouchableOpacity 
          onPress={() => setSelectedYear(selectedYear - 1)}
          style={styles.yearButton}
        >
          <Text style={styles.yearButtonText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.yearText}>{selectedYear}</Text>
        <TouchableOpacity 
          onPress={() => setSelectedYear(selectedYear + 1)}
          style={styles.yearButton}
        >
          <Text style={styles.yearButtonText}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStatsCards = () => {
    if (!monthlyStats) return null;

    const totalIncome = (monthlyStats.monthly_income || 0) + (monthlyStats.private_income || 0);
    
    return (
      <View style={styles.statsContainer}>
        <View style={styles.statsCard}>
          <TrendingUp size={24} color="#059669" />
          <Text style={styles.statsValue}>{totalIncome.toFixed(0)}₺</Text>
          <Text style={styles.statsLabel}>Toplam Gelir</Text>
        </View>
        
        <View style={styles.statsCard}>
          <Calendar size={24} color="#3B82F6" />
          <Text style={styles.statsValue}>{monthlyStats.paid_monthly_count || 0}</Text>
          <Text style={styles.statsLabel}>Aidat Ödeyenler</Text>
        </View>
        
        <View style={styles.statsCard}>
          <Check size={24} color="#8B5CF6" />
          <Text style={styles.statsValue}>{monthlyStats.paid_private_count || 0}</Text>
          <Text style={styles.statsLabel}>Özel Ders Ödeyenler</Text>
        </View>
      </View>
    );
  };

  const renderStudent = ({ item }: { item: Student }) => {
    const { monthlyPaid, privatePaid } = getStudentPaymentStatus(item.id);
    const hasPrivateLesson = item.private_lesson_count > 0;

    return (
      <View style={styles.paymentCard}>
        <View style={styles.studentHeader}>
          <View>
            <Text style={styles.studentName}>{item.name}</Text>
            <Text style={styles.courseGroup}>{item.course_group}</Text>
          </View>
        </View>

        <View style={styles.paymentContainer}>
          <TouchableOpacity
            style={styles.paymentItem}
            onPress={() => togglePayment(item.id, 'monthly')}
          >
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentType}>Aylık Aidat</Text>
              <Text style={styles.paymentAmount}>{item.monthly_fee}₺</Text>
            </View>
            <View style={[
              styles.paymentStatus,
              monthlyPaid ? styles.paymentStatusPaid : styles.paymentStatusUnpaid
            ]}>
              {monthlyPaid ? (
                <Check size={20} color="#FFFFFF" />
              ) : (
                <X size={20} color="#FFFFFF" />
              )}
            </View>
          </TouchableOpacity>

          {hasPrivateLesson && (
            <TouchableOpacity
              style={styles.paymentItem}
              onPress={() => togglePayment(item.id, 'private')}
            >
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentType}>
                  Özel Ders ({item.private_lesson_count} adet)
                </Text>
                <Text style={styles.paymentAmount}>
                  {item.private_lesson_fee * item.private_lesson_count}₺
                </Text>
              </View>
              <View style={[
                styles.paymentStatus,
                privatePaid ? styles.paymentStatusPaid : styles.paymentStatusUnpaid
              ]}>
                {privatePaid ? (
                  <Check size={20} color="#FFFFFF" />
                ) : (
                  <X size={20} color="#FFFFFF" />
                )}
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ödemeler</Text>
      </View>

      {renderMonthSelector()}
      {renderStatsCards()}

      <FlatList
        data={students}
        renderItem={renderStudent}
        keyExtractor={(item) => item.id.toString()}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Calendar size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>Bu ay için ödeme bilgisi yok</Text>
            <Text style={styles.emptySubtext}>Önce öğrenci ekleyiniz</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  monthSelector: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  monthChip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    marginLeft: 16,
  },
  monthChipSelected: {
    backgroundColor: '#3B82F6',
  },
  monthChipText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  monthChipTextSelected: {
    color: '#FFFFFF',
  },
  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  yearButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 8,
    marginHorizontal: 16,
  },
  yearButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
  },
  yearText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  statsCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  statsLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  list: {
    paddingHorizontal: 20,
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  studentHeader: {
    marginBottom: 16,
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  courseGroup: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  paymentContainer: {
    gap: 12,
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentType: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 2,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  paymentStatus: {
    borderRadius: 20,
    padding: 8,
    minWidth: 40,
    alignItems: 'center',
  },
  paymentStatusPaid: {
    backgroundColor: '#059669',
  },
  paymentStatusUnpaid: {
    backgroundColor: '#EF4444',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});