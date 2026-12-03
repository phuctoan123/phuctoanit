import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, Eye, EyeOff, Sparkles } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal, ConfirmDialog } from '../ui/Modal'
import { Badge } from '../ui/Badge'
import { Tabs } from '../ui/Tabs'
import { EmptyState, Skeleton } from '../ui/EmptyState'
import { getSkills, upsertSkill, updateSkill, deleteSkill } from '../../../lib/cms'
import type { Skill } from '../../../types/admin'
import { useToast } from '../../../hooks/useToast'

const LOTTIE_PRESETS = [
  { label: 'Window Layout (Kỹ thuật & Tích hợp)', value: 'assets/lottie/Window%20layout.lottie' },
  { label: 'AI Marketing Tools (Sản phẩm & Giải pháp)', value: 'assets/lottie/Ai-powered%20marketing%20tools%20abstract.lottie' },
  { label: 'Support (Thuyết trình & Tư vấn)', value: 'assets/lottie/Support.lottie' },
  { label: 'App To Desktop', value: 'assets/lottie/AppToDesktop.lottie' },
  { label: 'Designer', value: 'assets/lottie/Designer.lottie' },
  { label: 'Handshake Loop', value: 'assets/lottie/Handshake%20Loop.lottie' },
  { label: 'PC to Cloud Server', value: 'assets/lottie/Pc%20to%20Cloud%20Server.lottie' },
  { label: 'Search IMM', value: 'assets/lottie/search%20imm.lottie' },
  { label: 'Sample Animation', value: 'assets/lottie/Sample%20Animation.lottie' },
]

export function SkillsManager() {
  const { showToast } = useToast()
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Partial<Skill> | null>(null)
  const [saving, setSaving] = useState(false)
  const [formLang, setFormLang] = useState<'vi' | 'en'>('vi')

  const [deletingItem, setDeletingItem] = useState<Skill | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchList = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await getSkills()
    if (err) setError(err)
    else setSkills(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchList()
  }, [fetchList])

  const handleOpenCreate = () => {
    setEditingItem({
      title_vi: '',
      title_en: '',
      desc_vi: '',
      desc_en: '',
      icon: LOTTIE_PRESETS[0].value,
      sort_order: skills.length + 1,
      is_active: true,
    })
    setFormLang('vi')
    setModalOpen(true)
  }

  const handleOpenEdit = (item: Skill) => {
    setEditingItem({ ...item })
    setFormLang('vi')
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!editingItem) return
    if (!editingItem.title_vi?.trim()) {
      showToast('Vui lòng nhập tiêu đề kỹ năng (Tiếng Việt)', 'error')
      setFormLang('vi')
      return
    }

    setSaving(true)
    const { error: saveErr } = await upsertSkill(editingItem)
    setSaving(false)

    if (saveErr) {
      showToast('Lỗi lưu kỹ năng: ' + saveErr, 'error')
      return
    }

    showToast(editingItem.id ? 'Đã cập nhật kỹ năng!' : 'Đã thêm kỹ năng mới!', 'success')
    setModalOpen(false)
    fetchList()
  }

  const handleToggleActive = async (item: Skill) => {
    const nextActive = !item.is_active
    const { error: err } = await updateSkill(item.id, { is_active: nextActive })
    if (err) {
      showToast('Không thể cập nhật trạng thái: ' + err, 'error')
      return
    }
    setSkills((prev) => prev.map((s) => (s.id === item.id ? { ...s, is_active: nextActive } : s)))
    showToast(nextActive ? 'Đã bật hiển thị kỹ năng' : 'Đã ẩn kỹ năng', 'success')
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    setDeleting(true)
    const { error: err } = await deleteSkill(deletingItem.id)
    setDeleting(false)

    if (err) {
      showToast('Lỗi xóa kỹ năng: ' + err, 'error')
      return
    }

    showToast('Đã xóa kỹ năng', 'success')
    setDeletingItem(null)
    fetchList()
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between">
        <span>Lỗi tải danh sách kỹ năng: {error}</span>
        <Button size="sm" variant="secondary" onClick={fetchList}>
          Thử lại
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-sm text-[#6A6A6A]">
          Tổng cộng <strong className="text-[#1F1F1F]">{skills.length}</strong> kỹ năng ·{' '}
          <span>Khi có từ 4 kỹ năng trở lên, carousel trên trang chủ sẽ tự động bật vòng lặp 3D vô tận.</span>
        </div>
        <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={handleOpenCreate}>
          Thêm kỹ năng
        </Button>
      </div>

      {skills.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={24} />}
          title="Chưa có kỹ năng nào trong cơ sở dữ liệu"
          description="Nhấn 'Thêm kỹ năng' để tạo mới hoặc chạy file migration seed_skills.sql."
          action={
            <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={handleOpenCreate}>
              Thêm kỹ năng đầu tiên
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[#EDEDED] border border-[#EDEDED] rounded-xl overflow-hidden">
          {skills.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 p-4 bg-white hover:bg-[#FAFAFA] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 text-[#6A6A6A]">
                    #{item.sort_order}
                  </span>
                  <h3 className="text-sm font-semibold text-[#1F1F1F] truncate">{item.title_vi}</h3>
                  <Badge variant={item.is_active ? 'success' : 'muted'}>
                    {item.is_active ? 'Đang hiển thị' : 'Đang ẩn'}
                  </Badge>
                </div>
                {item.desc_vi && (
                  <p className="text-xs text-[#6A6A6A] mt-1 truncate">{item.desc_vi}</p>
                )}
                {item.icon && (
                  <p className="text-[11px] text-[#A8A8A8] mt-1 font-mono truncate">
                    Lottie: {decodeURIComponent(item.icon)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  title={item.is_active ? 'Ẩn kỹ năng' : 'Hiện kỹ năng'}
                  onClick={() => handleToggleActive(item)}
                >
                  {item.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
                </Button>
                <Button size="sm" variant="ghost" title="Chỉnh sửa" onClick={() => handleOpenEdit(item)}>
                  <Pencil size={15} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  title="Xóa"
                  className="text-red-500 hover:bg-red-50"
                  onClick={() => setDeletingItem(item)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm / Sửa kỹ năng */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem?.id ? 'Chỉnh sửa kỹ năng' : 'Thêm kỹ năng mới'}
      >
        {editingItem && (
          <div className="space-y-4">
            <Tabs
              tabs={[
                { id: 'vi', label: 'Tiếng Việt (VI)' },
                { id: 'en', label: 'English (EN)' },
              ]}
              activeTab={formLang}
              onChange={(k) => setFormLang(k as 'vi' | 'en')}
            />

            {formLang === 'vi' ? (
              <>
                <Input
                  label="Tiêu đề kỹ năng (VI) *"
                  placeholder="VD: Kỹ thuật & Tích hợp"
                  value={editingItem.title_vi ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, title_vi: e.target.value })}
                />
                <Input
                  label="Từ khóa ngắn (VI) — gợi ý 3 từ khóa ngăn cách bằng dấu •"
                  placeholder="VD: REST API • Cloud Hosting • SQL"
                  value={editingItem.desc_vi ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, desc_vi: e.target.value })}
                />
              </>
            ) : (
              <>
                <Input
                  label="Skill Title (EN)"
                  placeholder="e.g., Technical & Integration"
                  value={editingItem.title_en ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, title_en: e.target.value })}
                />
                <Input
                  label="Short Keywords (EN)"
                  placeholder="e.g., REST API • Cloud Hosting • SQL"
                  value={editingItem.desc_en ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, desc_en: e.target.value })}
                />
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4A4A4A] mb-1.5">
                Chọn Lottie Animation có sẵn
              </label>
              <select
                className="w-full h-10 px-3 text-sm bg-white border border-[#E2E2E2] rounded-lg focus:outline-none focus:border-[#FA520F]"
                value={
                  LOTTIE_PRESETS.some((p) => p.value === editingItem.icon)
                    ? (editingItem.icon ?? '')
                    : '__custom__'
                }
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setEditingItem({ ...editingItem, icon: e.target.value })
                  }
                }}
              >
                {LOTTIE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
                <option value="__custom__">Nhập đường dẫn / URL .lottie tùy chỉnh...</option>
              </select>
            </div>

            <Input
              label="Đường dẫn file .lottie (hoặc URL)"
              placeholder="assets/lottie/Window%20layout.lottie hoặc https://..."
              value={editingItem.icon ?? ''}
              onChange={(e) => setEditingItem({ ...editingItem, icon: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-3 items-end">
              <Input
                label="Thứ tự hiển thị"
                type="number"
                value={String(editingItem.sort_order ?? 1)}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, sort_order: parseInt(e.target.value, 10) || 0 })
                }
              />
              <label className="flex items-center gap-2 h-10 px-3 border border-[#EDEDED] rounded-lg cursor-pointer text-sm text-[#1F1F1F]">
                <input
                  type="checkbox"
                  checked={editingItem.is_active ?? true}
                  onChange={(e) => setEditingItem({ ...editingItem, is_active: e.target.checked })}
                  className="accent-[#FA520F]"
                />
                Hiển thị trên website
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EDEDED]">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Hủy
              </Button>
              <Button variant="primary" onClick={handleSave} loading={saving}>
                Lưu kỹ năng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Dialog xác nhận xóa */}
      <ConfirmDialog
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa kỹ năng?"
        description={`Bạn có chắc muốn xóa "${deletingItem?.title_vi}"? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa kỹ năng"
      />
    </div>
  )
}
