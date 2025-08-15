import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, CreditCard as Edit, Trash2, Search, User } from 'lucide-react-native';
import { dbManager, Student, CourseGroup } from '@/database/database';

export default function StudentsScreen() {
  const [students, setStudents] = useState<Student[]>([]);
  const [courseGroups, setCourseGroups] = useState<CourseGroup[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    course_group: '',
    monthly_fee: '',
    private_lesson_fee: '',
    private_lesson_count: '',
  });

  useEffect(() => {
    initializeDatabase();
  }, []);

  const initializeDatabase = async () => {
    try {
      await dbManager.init();
      await loadData();
    } catch (error) {
      console.error('Database initialization error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const [studentsData, groupsData] = await Promise.all([
        dbManager.getStudents(),
        dbManager.getCourseGroups()
      ]);
      setStudents(studentsData);
      setCourseGroups(groupsData);
    } catch (error) {
      console.error('Data loading error:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      course_group: '',
      monthly_fee: '',
      private_lesson_fee: '',
      private_lesson_count: '',
    });
    setEditingStudent(null);
  };

  const handleSaveStudent = async () => {
    if (!formData.name || !formData.course_group) {
      Alert.alert('Hata', 'Öğrenci adı ve kurs grubu zorunludur.');
      return;
    }

    try {
      const studentData = {
        name: formData.name,
        phone: formData.phone,
        course_group: formData.course_group,
        monthly_fee: parseFloat(formData.monthly_fee) || 0,
        private_lesson_fee: parseFloat(formData.private_lesson_fee) || 0,
        private_lesson_count: parseInt(formData.private_lesson_count) || 0,
      };

      if (editingStudent) {
        await dbManager.updateStudent(editingStudent.id, studentData);
      } else {
        await dbManager.addStudent(studentData);
      }

      await loadData();
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Save student error:', error);
      Alert.alert('Hata', 'Öğrenci kaydedilirken bir hata oluştu.');
    }
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      phone: student.phone || '',
      course_group: student.course_group,
      monthly_fee: student.monthly_fee.toString(),
      private_lesson_fee: student.private_lesson_fee.toString(),
      private_lesson_count: student.private_lesson_count.toString(),
    });
    setShowAddModal(true);
  };

  const handleDeleteStudent = (student: Student) => {
    Alert.alert(
      'Öğrenciyi Sil',
      `${student.name} adlı öğrenciyi silmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await dbManager.deleteStudent(student.id);
              await loadData();
            } catch (error) {
              console.error('Delete student error:', error);
              Alert.alert('Hata', 'Öğrenci silinirken bir hata oluştu.');
            }
          },
        },
      ]
    );
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.course_group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderStudent = ({ item }: { item: Student }) => (
    <View style={styles.studentCard}>
      <View style={styles.studentHeader}>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName}>{item.name}</Text>
          <Text style={styles.courseGroup}>{item.course_group}</Text>
          {item.phone && <Text style={styles.phone}>{item.phone}</Text>}
        </View>
        <View style={styles.studentActions}>
          <TouchableOpacity onPress={() => handleEditStudent(item)} style={styles.actionButton}>
            <Edit size={18} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDeleteStudent(item)} style={styles.actionButton}>
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.feeContainer}>
        <View style={styles.feeItem}>
          <Text style={styles.feeLabel}>Aylık Aidat</Text>
          <Text style={styles.feeValue}>{item.monthly_fee}₺</Text>
        </View>
        {item.private_lesson_count > 0 && (
          <View style={styles.feeItem}>
            <Text style={styles.feeLabel}>Özel Ders ({item.private_lesson_count} adet)</Text>
            <Text style={styles.feeValue}>{item.private_lesson_fee * item.private_lesson_count}₺</Text>
          </View>
        )}
      </View>
    </View>
  );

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
        <Text style={styles.title}>Öğrenciler</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addButton}>
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#6B7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Öğrenci veya kurs ara..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={filteredStudents}
        renderItem={renderStudent}
        keyExtractor={(item) => item.id.toString()}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <User size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>Henüz öğrenci eklenmemiş</Text>
            <Text style={styles.emptySubtext}>Yeni öğrenci eklemek için + butonuna tıklayın</Text>
          </View>
        }
      />

      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowAddModal(false); resetForm(); }}>
              <Text style={styles.cancelButton}>İptal</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingStudent ? 'Öğrenciyi Düzenle' : 'Yeni Öğrenci'}
            </Text>
            <TouchableOpacity onPress={handleSaveStudent}>
              <Text style={styles.saveButton}>Kaydet</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Öğrenci Adı *</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Öğrenci adını girin"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Telefon</Text>
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(text) => setFormData({ ...formData, phone: text })}
                placeholder="Telefon numarası"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Kurs Grubu *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupSelector}>
                {courseGroups.map((group) => (
                  <TouchableOpacity
                    key={group.id}
                    style={[
                      styles.groupChip,
                      formData.course_group === group.name && styles.groupChipSelected
                    ]}
                    onPress={() => {
                      setFormData({ 
                        ...formData, 
                        course_group: group.name,
                        monthly_fee: group.default_fee.toString()
                      });
                    }}
                  >
                    <Text style={[
                      styles.groupChipText,
                      formData.course_group === group.name && styles.groupChipTextSelected
                    ]}>
                      {group.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Aylık Aidat (₺)</Text>
              <TextInput
                style={styles.input}
                value={formData.monthly_fee}
                onChangeText={(text) => setFormData({ ...formData, monthly_fee: text })}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Özel Ders Ücreti (₺)</Text>
              <TextInput
                style={styles.input}
                value={formData.private_lesson_fee}
                onChangeText={(text) => setFormData({ ...formData, private_lesson_fee: text })}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Özel Ders Adeti</Text>
              <TextInput
                style={styles.input}
                value={formData.private_lesson_count}
                onChangeText={(text) => setFormData({ ...formData, private_lesson_count: text })}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    padding: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginVertical: 16,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  list: {
    paddingHorizontal: 20,
  },
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  studentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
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
    marginBottom: 2,
  },
  phone: {
    fontSize: 14,
    color: '#6B7280',
  },
  studentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  feeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  feeItem: {
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  feeValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#059669',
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  cancelButton: {
    fontSize: 16,
    color: '#6B7280',
  },
  saveButton: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
  },
  modalContent: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  groupSelector: {
    marginTop: 8,
  },
  groupChip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  groupChipSelected: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  groupChipText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  groupChipTextSelected: {
    color: '#FFFFFF',
  },
});