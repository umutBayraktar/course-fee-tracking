import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, CreditCard as Edit, Trash2, BookOpen, Info } from 'lucide-react-native';
import { dbManager, CourseGroup } from '@/database/database';

export default function SettingsScreen() {
  const [courseGroups, setCourseGroups] = useState<CourseGroup[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<CourseGroup | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    default_fee: '',
    description: '',
  });

  useEffect(() => {
    loadCourseGroups();
  }, []);

  const loadCourseGroups = async () => {
    try {
      const groups = await dbManager.getCourseGroups();
      setCourseGroups(groups);
    } catch (error) {
      console.error('Course groups loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      default_fee: '',
      description: '',
    });
    setEditingGroup(null);
  };

  const handleSaveGroup = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Hata', 'Kurs grubu adı zorunludur.');
      return;
    }

    const feeValue = parseFloat(formData.default_fee) || 0;

    try {
      const groupData = {
        name: formData.name.trim(),
        default_fee: feeValue,
        description: formData.description.trim(),
      };

      if (editingGroup) {
        await dbManager.updateCourseGroup(editingGroup.id, groupData);
        Alert.alert('Başarılı', 'Kurs grubu güncellendi.');
      } else {
        await dbManager.addCourseGroup(groupData);
        Alert.alert('Başarılı', 'Yeni kurs grubu eklendi.');
      }

      setShowAddModal(false);
      resetForm();
      loadCourseGroups();
    } catch (error) {
      console.error('Save group error:', error);
      Alert.alert('Hata', 'Kurs grubu kaydedilirken bir hata oluştu.');
    }
  };

  const handleEditGroup = (group: CourseGroup) => {
    setEditingGroup(group);
    setFormData({
      name: group.name,
      default_fee: group.default_fee.toString(),
      description: group.description || '',
    });
    setShowAddModal(true);
  };

  const handleDeleteGroup = (group: CourseGroup) => {
    Alert.alert(
      'Kurs Grubunu Sil',
      `"${group.name}" kurs grubunu silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: async () => {
            try {
              await dbManager.deleteCourseGroup(group.id);
              Alert.alert('Başarılı', 'Kurs grubu silindi.');
              loadCourseGroups();
            } catch (error: any) {
              console.error('Delete group error:', error);
              Alert.alert('Hata', error.message || 'Kurs grubu silinirken bir hata oluştu.');
            }
          }
        },
      ]
    );
  };

  const renderCourseGroup = (group: CourseGroup) => (
    <View key={group.id} style={styles.groupCard}>
      <View style={styles.groupHeader}>
        <View style={styles.groupInfo}>
          <Text style={styles.groupName}>{group.name}</Text>
          <Text style={styles.groupFee}>Varsayılan Ücret: {group.default_fee}₺</Text>
          {group.description && (
            <Text style={styles.groupDescription}>{group.description}</Text>
          )}
        </View>
        <View style={styles.groupActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleEditGroup(group)}
          >
            <Edit size={18} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDeleteGroup(group)}
          >
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Ayarlar yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Kurs Grupları Bölümü */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Kurs Grupları</Text>
            <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addGroupButton}>
              <Plus size={20} color="#3B82F6" />
              <Text style={styles.addGroupText}>Yeni Grup</Text>
            </TouchableOpacity>
          </View>

          {courseGroups.map(renderCourseGroup)}
        </View>

        {/* Uygulama Bilgileri */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Uygulama Bilgileri</Text>
          
          <View style={styles.infoCard}>
            <Info size={24} color="#3B82F6" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Kurs Merkezi Yönetim Sistemi</Text>
              <Text style={styles.infoDescription}>
                Öğrenci takibi, ödeme yönetimi ve gelir analizleri için tasarlanmış
                kapsamlı yönetim uygulaması.
              </Text>
              <Text style={styles.infoVersion}>Versiyon: 1.0.0</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowAddModal(false); resetForm(); }}>
              <Text style={styles.cancelButton}>İptal</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingGroup ? 'Grubu Düzenle' : 'Yeni Kurs Grubu'}
            </Text>
            <TouchableOpacity onPress={handleSaveGroup}>
              <Text style={styles.saveButton}>Kaydet</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Grup Adı *</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Kurs grubu adı"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Varsayılan Ücret (₺)</Text>
              <TextInput
                style={styles.input}
                value={formData.default_fee}
                onChangeText={(text) => setFormData({ ...formData, default_fee: text })}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Açıklama</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Kurs grubu açıklaması"
                multiline
                numberOfLines={3}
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
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  addGroupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  addGroupText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  groupFee: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
    marginBottom: 4,
  },
  groupDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  groupActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  infoDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 8,
  },
  infoVersion: {
    fontSize: 12,
    color: '#9CA3AF',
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
});