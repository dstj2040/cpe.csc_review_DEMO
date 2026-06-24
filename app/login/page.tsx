'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'


export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('') // สำหรับเก็บลงตาราง profiles
  const [isSignUp, setIsSignUp] = useState(false) // เช็คว่าเป็นโหมดสมัครสมาชิกไหม
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    if (isSignUp) {
      // 1. ระบบสมัครสมาชิก (Sign Up)
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })

      if (error) {
        setMessage(`❌ เกิดข้อผิดพลาด: ${error.message}`)
        setLoading(false)
        return
      }

      // 2. ถ้าสมัครผ่าน ให้เอา user.id และ username ไปบันทึกในตาราง profiles
      if (data?.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            { id: data.user.id, username: username }
          ])

        if (profileError) {
          setMessage(`⚠️ สมัครสมาชิกสำเร็จ แต่บันทึกชื่อผู้ใช้ไม่สำเร็จ: ${profileError.message}`)
        } else {
          setMessage('🎉 สมัครสมาชิกสำเร็จแล้ว! next step please log in')
        }
      }
    } else {
      // 3. ระบบล็อกอิน (Sign In)
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setMessage(`❌ เข้าสู่ระบบไม่สำเร็จ: ${error.message}`)
      } else {
        setMessage('🚀 เข้าสู่ระบบสำเร็จ กำลังพากลับหน้าหลัก...')
        setTimeout(() => {
          router.push('/')
          router.refresh()
        }, 1500)
      }
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto w-full max-w-md">
        <h2 className="text-center text-3xl font-extrabold text-gray-900">
          {isSignUp ? 'สมัครสมาชิกใหม่' : 'เข้าสู่ระบบบัญชีของคุณ'}
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          {isSignUp ? 'แล้วมาเขียนรีวิวให้ทุกคนได้อ่านกันเถอะ!' : 'ยินดีต้อนรับกลับเข้าระบบรีวิววิชาเรียน'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto w-full max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-xl sm:px-10 border border-gray-200">
          <form className="space-y-6" onSubmit={handleAuth}>
            
            {/* แสดงช่องกรอก Username เฉพาะตอนกดสมัครสมาชิกเท่านั้น */}
            {isSignUp && (
              <div>
                <label className="block text-sm font-medium text-gray-700">ชื่อผู้ใช้ (Username / นามแฝง)</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 text-gray-800 placeholder:text-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                  placeholder="เช่น cpe_senior32"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">อีเมลนิสิต / อีเมลทั่วไป</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 text-gray-800 placeholder:text-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="example@ku.th"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">รหัสผ่าน</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 text-gray-800 placeholder:text-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="••••••••"
              />
            </div>

            {message && (
              <div className={`p-3 rounded-md text-sm ${message.startsWith('❌') || message.startsWith('⚠️') ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
                {message}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-900 hover:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              >
                {loading ? 'กำลังประมวลผล...' : isSignUp ? 'ยืนยันการสมัครสมาชิก' : 'เข้าสู่ระบบ'}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center text-sm">
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setMessage(''); }}
              className="font-medium text-blue-800 hover:text-blue-500"
            >
              {isSignUp ? 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบเลย' : 'ยังไม่มีบัญชีใช่ไหม? สมัครสมาชิกที่นี่'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}