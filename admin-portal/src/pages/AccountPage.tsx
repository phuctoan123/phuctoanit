import { useState } from 'react'
import { LogOut, Mail, Calendar, KeyRound, Eye, EyeOff, Lock } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/admin/ui/Button'
import { ConfirmDialog } from '../components/admin/ui/Modal'
import { formatDateShort } from '../lib/utils'
import { useToast } from '../hooks/useToast'

export function AccountPage() {
  const { user, signIn, signOut, resetPasswordForEmail, updatePassword } = useAuth()
  const { showToast } = useToast()
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await signOut()
  }

  const handleResetPassword = async () => {
    if (!user?.email) return
    setSendingReset(true)
    const { error } = await resetPasswordForEmail(user.email)
    setSendingReset(false)
    if (error) {
      showToast('Không thể gửi email đặt lại mật khẩu. Thử lại.', 'error')
    } else {
      showToast('Email đặt lại mật khẩu đã được gửi! Kiểm tra hộp thư của bạn.', 'success')
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.email) return
    if (!currentPassword) {
      showToast('Vui lòng nhập mật khẩu hiện tại.', 'error')
      return
    }
    if (newPassword.length < 6) {
      showToast('Mật khẩu mới phải có ít nhất 6 ký tự.', 'error')
      return
    }
    if (newPassword === currentPassword) {
      showToast('Mật khẩu mới phải khác mật khẩu hiện tại.', 'error')
      return
    }
    if (newPassword !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp.', 'error')
      return
    }

    setUpdatingPassword(true)
    const { error: verifyError } = await signIn(user.email, currentPassword)
    if (verifyError) {
      setUpdatingPassword(false)
      showToast('Mật khẩu hiện tại không đúng.', 'error')
      return
    }

    const { error } = await updatePassword(newPassword)
    setUpdatingPassword(false)
    if (error) {
      showToast('Không thể đổi mật khẩu: ' + error, 'error')
    } else {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
      showToast('Đổi mật khẩu thành công!', 'success')
    }
  }

  return (
    <div className="space-y-5 max-w-xl">
      <div>
        <h1 className="text-xl font-bold text-[#1F1F1F]">Tài khoản quản trị</h1>
        <p className="text-sm text-[#6A6A6A] mt-0.5">Thông tin tài khoản và phiên đăng nhập</p>
      </div>

      <div className="bg-white rounded-xl border border-[#EDEDED] p-6 space-y-5">
        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FA520F] flex items-center justify-center">
            <span className="text-white font-bold text-2xl">
              {user?.email?.[0]?.toUpperCase() || 'A'}
            </span>
          </div>
          <div>
            <div className="text-base font-semibold text-[#1F1F1F]">Quản trị viên</div>
            <div className="text-sm text-[#6A6A6A]">Tài khoản duy nhất</div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EDEDED] space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <Mail size={15} className="text-[#A8A8A8]" />
            <span className="text-[#6A6A6A]">Email</span>
            <span className="ml-auto font-medium text-[#1F1F1F]">{user?.email}</span>
          </div>
          {user?.created_at && (
            <div className="flex items-center gap-3 text-sm">
              <Calendar size={15} className="text-[#A8A8A8]" />
              <span className="text-[#6A6A6A]">Ngày tạo tài khoản</span>
              <span className="ml-auto text-[#1F1F1F]">{formatDateShort(user.created_at)}</span>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#EDEDED] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-[#4A4A4A]">Bảo mật &amp; Mật khẩu</div>
          </div>

          <div
            className={`transition-all duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              showPasswordForm
                ? 'bg-[#FAFAFA] border border-[#E5E5E5] rounded-2xl p-4 shadow-sm'
                : 'bg-transparent border border-transparent rounded-lg p-0'
            }`}
          >
            {/* Trigger bar (ẩn mượt khi mở form) */}
            <div
              className={`grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                showPasswordForm ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
              }`}
            >
              <div className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={<Lock size={14} />}
                    onClick={() => setShowPasswordForm(true)}
                  >
                    Đổi mật khẩu
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<KeyRound size={14} />}
                    onClick={handleResetPassword}
                    loading={sendingReset}
                  >
                    Gửi link đặt lại qua email
                  </Button>
                </div>
              </div>
            </div>

            {/* Morphing password fields */}
            <div
              className={`grid transition-all duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                showPasswordForm
                  ? 'grid-rows-[1fr] opacity-100 scale-100'
                  : 'grid-rows-[0fr] opacity-0 scale-[0.97] pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                <form onSubmit={handleUpdatePassword} className="space-y-3 pt-0.5">
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Mật khẩu hiện tại"
                      autoComplete="current-password"
                      required={showPasswordForm}
                      tabIndex={showPasswordForm ? 0 : -1}
                      className="w-full h-10 px-3 pr-10 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                    />
                    <button
                      type="button"
                      tabIndex={showPasswordForm ? 0 : -1}
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A8A8] hover:text-[#4A4A4A] transition-colors"
                    >
                      {showCurrentPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                      autoComplete="new-password"
                      required={showPasswordForm}
                      tabIndex={showPasswordForm ? 0 : -1}
                      className="w-full h-10 px-3 pr-10 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                    />
                    <button
                      type="button"
                      tabIndex={showPasswordForm ? 0 : -1}
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A8A8] hover:text-[#4A4A4A] transition-colors"
                    >
                      {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Xác nhận mật khẩu mới"
                    autoComplete="new-password"
                    required={showPasswordForm}
                    tabIndex={showPasswordForm ? 0 : -1}
                    className="w-full h-10 px-3 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                  />
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      loading={updatingPassword}
                      tabIndex={showPasswordForm ? 0 : -1}
                    >
                      Cập nhật mật khẩu
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      tabIndex={showPasswordForm ? 0 : -1}
                      onClick={() => {
                        setShowPasswordForm(false)
                        setCurrentPassword('')
                        setNewPassword('')
                        setConfirmPassword('')
                      }}
                    >
                      Huỷ
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EDEDED]">
          <Button
            variant="danger"
            icon={<LogOut size={15} />}
            onClick={() => setConfirmLogout(true)}
          >
            Đăng xuất
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Đăng xuất?"
        description="Bạn sẽ được chuyển về trang đăng nhập."
        confirmLabel="Đăng xuất"
        cancelLabel="Huỷ"
        loading={loggingOut}
      />
    </div>
  )
}
