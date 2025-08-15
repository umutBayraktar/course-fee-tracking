import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { TrendingUp, Users, DollarSign, Calendar } from 'lucide-react-native';
import { dbManager } from '@/database/database';

const screenWidth = Dimensions.get('window').width;

export default function ReportsScreen() {
  const [yearlyStats, setYearlyStats] = useState<any[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadYearlyData();
  }, [selectedYear]);

  const loadYearlyData = async () => {
    try {
      const stats = await dbManager.getYearlyStats(selectedYear);
      setYearlyStats(stats);
    } catch (error) {
      console.error('Yearly data loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const currentMonth = new Date().getMonth();
  const currentMonthStats = yearlyStats[currentMonth];
  const totalYearlyIncome = yearlyStats.reduce((sum, month) => 
    sum + (month.monthly_income || 0) + (month.private_income || 0), 0
  );

  const chartConfig = {
    backgroundColor: '#FFFFFF',
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(55, 65, 81, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#3B82F6',
    },
  };

  const incomeData = {
    labels: yearlyStats.slice(0, 6).map(stat => stat.month.substring(0, 3)),
    datasets: [
      {
        data: yearlyStats.slice(0, 6).map(stat => (stat.monthly_income || 0) + (stat.private_income || 0)),
        color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
        strokeWidth: 3,
      },
    ],
  };

  const studentData = {
    labels: yearlyStats.slice(0, 6).map(stat => stat.month.substring(0, 3)),
    datasets: [
      {
        data: yearlyStats.slice(0, 6).map(stat => stat.total_students || 0),
      },
    ],
  };

  const pieData = [
    {
      name: 'Aylık Aidat',
      population: currentMonthStats?.monthly_income || 0,
      color: '#3B82F6',
      legendFontColor: '#374151',
      legendFontSize: 14,
    },
    {
      name: 'Özel Ders',
      population: currentMonthStats?.private_income || 0,
      color: '#8B5CF6',
      legendFontColor: '#374151',
      legendFontSize: 14,
    },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Raporlar yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Raporlar</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Özet Kartları */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <DollarSign size={24} color="#059669" />
            <Text style={styles.summaryValue}>{totalYearlyIncome.toFixed(0)}₺</Text>
            <Text style={styles.summaryLabel}>Yıllık Toplam</Text>
          </View>
          
          <View style={styles.summaryCard}>
            <Users size={24} color="#3B82F6" />
            <Text style={styles.summaryValue}>{currentMonthStats?.total_students || 0}</Text>
            <Text style={styles.summaryLabel}>Aktif Öğrenci</Text>
          </View>
          
          <View style={styles.summaryCard}>
            <TrendingUp size={24} color="#8B5CF6" />
            <Text style={styles.summaryValue}>
              {((currentMonthStats?.monthly_income || 0) + (currentMonthStats?.private_income || 0)).toFixed(0)}₺
            </Text>
            <Text style={styles.summaryLabel}>Bu Ay</Text>
          </View>
        </View>

        {/* Aylık Gelir Trendi */}
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Aylık Gelir Trendi</Text>
          {incomeData.datasets[0].data.some(val => val > 0) ? (
            <LineChart
              data={incomeData}
              width={screenWidth - 40}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          ) : (
            <View style={styles.noDataContainer}>
              <Text style={styles.noDataText}>Henüz veri bulunmuyor</Text>
            </View>
          )}
        </View>

        {/* Öğrenci Sayısı Grafiği */}
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Aylık Öğrenci Sayıları</Text>
          {studentData.datasets[0].data.some(val => val > 0) ? (
            <BarChart
              data={studentData}
              width={screenWidth - 40}
              height={220}
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) => `rgba(139, 92, 246, ${opacity})`,
              }}
              style={styles.chart}
            />
          ) : (
            <View style={styles.noDataContainer}>
              <Text style={styles.noDataText}>Henüz veri bulunmuyor</Text>
            </View>
          )}
        </View>

        {/* Gelir Dağılımı */}
        {currentMonthStats && ((currentMonthStats.monthly_income || 0) + (currentMonthStats.private_income || 0)) > 0 && (
          <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Bu Ay Gelir Dağılımı</Text>
            <PieChart
              data={pieData}
              width={screenWidth - 40}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              style={styles.chart}
            />
          </View>
        )}

        {/* Aylık Detay Tablosu */}
        <View style={styles.tableContainer}>
          <Text style={styles.chartTitle}>Aylık Detaylar</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 2 }]}>Ay</Text>
            <Text style={[styles.tableHeaderText, { flex: 1 }]}>Öğrenci</Text>
            <Text style={[styles.tableHeaderText, { flex: 2 }]}>Gelir</Text>
          </View>
          {yearlyStats.map((monthStat, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.tableCell, { flex: 2 }]}>{monthStat.month}</Text>
              <Text style={[styles.tableCell, { flex: 1 }]}>{monthStat.total_students || 0}</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>
                {((monthStat.monthly_income || 0) + (monthStat.private_income || 0)).toFixed(0)}₺
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
  content: {
    flex: 1,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  chart: {
    borderRadius: 16,
  },
  noDataContainer: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
  },
  noDataText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  tableContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
  },
  tableHeaderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#374151',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableCell: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});