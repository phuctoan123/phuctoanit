import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button } from '../components/admin/ui/Button'
import { Input } from '../components/admin/ui/Input'
import { useAuth } from '../hooks/useAuth'

export function LoginPage() {
  const { session, signIn, resetPasswordForEmail, loading, isPasswordRecovery } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [forgotMode, setForgotMode] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  if (!loading && isPasswordRecovery) {
    return <Navigate to="/admin/reset-password" replace />
  }

  if (!loading && session) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Vui lòng nhập email và mật khẩu.')
      return
    }
    setSubmitting(true)
    const { error } = await signIn(email, password)
    setSubmitting(false)
    if (error) {
      setError('Email hoặc mật khẩu không đúng. Vui lòng thử lại.')
    } else {
      navigate('/admin', { replace: true })
    }
  }

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('Vui lòng nhập email quản trị.')
      return
    }
    setSubmitting(true)
    const { error } = await resetPasswordForEmail(email.trim())
    setSubmitting(false)
    if (error) {
      setError('Không thể gửi email khôi phục. Vui lòng kiểm tra lại email hoặc thử lại sau.')
    } else {
      setResetSent(true)
    }
  }

  const switchToForgot = () => {
    setError('')
    setResetSent(false)
    setForgotMode(true)
  }

  const switchToLogin = () => {
    setError('')
    setResetSent(false)
    setForgotMode(false)
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#FA520F] flex items-center justify-center mb-4 shadow-md">
            <span className="text-white font-bold text-xl">PT</span>
          </div>
          <h1 className="text-xl font-bold text-[#1F1F1F]">
            {forgotMode ? 'Khôi phục mật khẩu' : 'Đăng nhập quản trị'}
          </h1>
          <p className="text-sm text-[#6A6A6A] mt-1 text-center">
            {forgotMode ? 'Nhập email để nhận liên kết đặt lại mật khẩu' : 'Quản lý website và khách hàng'}
          </p>
        </div>

        {forgotMode ? (
          <div
            className="bg-white rounded-2xl border border-[#EDEDED] p-6 space-y-4"
            style={{ boxShadow: 'rgba(0,0,0,0.04) 0px 4px 12px' }}
          >
            {resetSent ? (
              <div className="space-y-4 text-center py-1">
                <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#1F1F1F]">Đã gửi email khôi phục</h2>
                  <p className="text-sm text-[#6A6A6A] mt-1">
                    Vui lòng kiểm tra hộp thư (kể cả thư mục Spam) của <span className="font-medium text-[#1F1F1F]">{email}</span> và bấm vào liên kết đặt lại mật khẩu.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  icon={<ArrowLeft size={15} />}
                  onClick={switchToLogin}
                >
                  Quay lại đăng nhập
                </Button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <Input
                  label="Email quản trị"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@phuctoanit.id.vn"
                  autoComplete="email"
                  required
                />

                {error && (
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                    <Mail size={14} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  loading={submitting}
                >
                  Gửi link đặt lại mật khẩu
                </Button>

                <button
                  type="button"
                  onClick={switchToLogin}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#6A6A6A] hover:text-[#1F1F1F] transition-colors pt-1"
                >
                  <ArrowLeft size={13} />
                  Quay lại đăng nhập
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Form */
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#EDEDED] p-6 space-y-4"
            style={{ boxShadow: 'rgba(0,0,0,0.04) 0px 4px 12px' }}
          >
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@phuctoanit.id.vn"
              autoComplete="email"
              required
            />
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#4A4A4A]">Mật khẩu</label>
                <button
                  type="button"
                  onClick={switchToForgot}
                  className="text-xs font-medium text-[#FA520F] hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full h-11 px-3 pr-10 text-sm text-[#1F1F1F] bg-white border border-[#C7C7C7] rounded-lg focus:outline-none focus:border-[#FA520F] focus:ring-1 focus:ring-[#FA520F] placeholder:text-[#A8A8A8] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A8A8] hover:text-[#4A4A4A] transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                <Lock size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              loading={submitting}
            >
              Đăng nhập
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-[#A8A8A8] mt-6">
          phuctoanit.id.vn — Admin Portal v1.0
        </p>
      </div>
    </div>
  )
}
