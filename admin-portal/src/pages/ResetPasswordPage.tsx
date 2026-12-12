import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/admin/ui/Button'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export function ResetPasswordPage() {
  const { session, loading: authLoading, updatePassword, clearPasswordRecovery } = useAuth()
  const navigate = useNavigate()

  const [verifying, setVerifying] = useState(true)
  const [linkError, setLinkError] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function verifyRecoveryLink() {
      const searchParams = new URLSearchParams(window.location.search)
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))

      const urlErrorDesc =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error')

      if (urlErrorDesc) {
        if (!cancelled) {
          setLinkError('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại email mới.')
          setVerifying(false)
        }
        return
      }

      const code = searchParams.get('code')
      const tokenHash = searchParams.get('token_hash')
      const type = searchParams.get('type')

      if (code) {
        const { data: existing } = await supabase.auth.getSession()
        if (!existing.session) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error && !cancelled) {
            setLinkError('Liên kết đặt lại mật khẩu đã hết hạn hoặc đã được sử dụng.')
            setVerifying(false)
            return
          }
        }
      } else if (tokenHash && type === 'recovery') {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'recovery',
        })
        if (error && !cancelled) {
          setLinkError('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.')
          setVerifying(false)
          return
        }
      }

      if (!cancelled) {
        setVerifying(false)
      }
    }

    verifyRecoveryLink()

    return () => {
      cancelled = true
    }
  }, [])

  const isChecking = verifying || authLoading
  const hasValidSession = Boolean(session)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (newPassword.length < 6) {
      setFormError('Mật khẩu mới phải có ít nhất 6 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError('Mật khẩu mới không trùng khớp. Vui lòng kiểm tra lại !')
      return
    }

    setSubmitting(true)
    const { error } = await updatePassword(newPassword)
    setSubmitting(false)

    if (error) {
      setFormError(error || 'Không thể cập nhật mật khẩu. Vui lòng thử lại.')
      return
    }

    clearPasswordRecovery()
    setSuccess(true)
    window.setTimeout(() => {
      navigate('/admin', { replace: true })
    }, 1500)
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#FA520F] flex items-center justify-center mb-4 shadow-md">
            <span className="text-white font-bold text-xl">PT</span>
          </div>
          <h1 className="text-xl font-bold text-[#1F1F1F]">Đặt lại mật khẩu</h1>
          <p className="text-sm text-[#6A6A6A] mt-1 text-center">
            Thiết lập mật khẩu mới cho tài khoản quản trị
          </p>
        </div>

        <div
          className="bg-white rounded-2xl border border-[#EDEDED] p-6"
          style={{ boxShadow: 'rgba(0,0,0,0.04) 0px 4px 12px' }}
        >
          {isChecking ? (
            <div className="py-6 text-center text-sm text-[#6A6A6A]">
              Đang xác thực liên kết khôi phục...
            </div>
          ) : success ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#1F1F1F]">Đổi mật khẩu thành công</h2>
                <p className="text-sm text-[#6A6A6A] mt-1">
                  Đang chuyển hướng vào trang quản trị...
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => navigate('/admin', { replace: true })}
              >
                Vào trang quản trị
              </Button>
            </div>
          ) : linkError || !hasValidSession ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                <AlertCircle size={22} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#1F1F1F]">Liên kết không khả dụng</h2>
                <p className="text-sm text-[#6A6A6A] mt-1">
                  {linkError || 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại email mới.'}
                </p>
              </div>
              <Link
                to="/admin/login"
                className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg bg-[#FA520F] text-white text-sm font-medium hover:bg-[#e1470a] transition-colors"
              >
                <ArrowLeft size={15} />
                Quay lại đăng nhập
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#4A4A4A]">Mật khẩu mới</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    autoComplete="new-password"
                    required
                    className="w-full h-11 px-3 pr-10 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A8A8] hover:text-[#4A4A4A] transition-colors"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#4A4A4A]">Xác nhận mật khẩu mới</label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    autoComplete="new-password"
                    required
                    className="w-full h-11 px-3 pr-10 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A8A8] hover:text-[#4A4A4A] transition-colors"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                  <Lock size={14} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={submitting}
              >
                Lưu mật khẩu mới
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-[#A8A8A8] mt-6">
          phuctoanit.id.vn — Admin Portal v1.0
        </p>
      </div>
    </div>
  )
}
