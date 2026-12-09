import React, { useState, useEffect } from 'react'

export default function ChangePasswordModal({
  isOpen,
  onClose,
  currentUser,
  onPasswordChanged
}) {
  const isExecutiveAdmin = currentUser?.username?.endsWith('_admin')

  const [activeTab, setActiveTab] = useState('self') // 'self' | 'office'

  // Self password form states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Office staff management states
  const [officeUsers, setOfficeUsers] = useState([])
  const [isLoadingOfficeUsers, setIsLoadingOfficeUsers] = useState(false)
  const [selectedStaffUser, setSelectedStaffUser] = useState(null)
  const [staffNewPassword, setStaffNewPassword] = useState('')
  const [staffConfirmPassword, setStaffConfirmPassword] = useState('')
  const [showStaffNew, setShowStaffNew] = useState(false)
  const [isSubmittingStaff, setIsSubmittingStaff] = useState(false)
  const [staffErrorMsg, setStaffErrorMsg] = useState('')
  const [staffSuccessMsg, setStaffSuccessMsg] = useState('')

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setErrorMsg('')
      setSuccessMsg('')
      setStaffErrorMsg('')
      setStaffSuccessMsg('')
      setSelectedStaffUser(null)
      setStaffNewPassword('')
      setStaffConfirmPassword('')
      setActiveTab('self')

      if (isExecutiveAdmin) {
        fetchOfficeUsers()
      }
    }
  }, [isOpen, isExecutiveAdmin])

  const fetchOfficeUsers = async () => {
    setIsLoadingOfficeUsers(true)
    try {
      const token = localStorage.getItem('authToken') || currentUser?.token
      const response = await fetch('/api/users/office', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      })
      if (response.ok) {
        const data = await response.json()
        setOfficeUsers(data)
      }
    } catch (err) {
      console.error('Error fetching office accounts:', err)
    } finally {
      setIsLoadingOfficeUsers(false)
    }
  }

  if (!isOpen) return null

  // Self password change handler
  const handleSelfPasswordChange = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!currentPassword) {
      setErrorMsg('Please enter your current password.')
      return
    }
    if (!newPassword) {
      setErrorMsg('Please enter a new password.')
      return
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation password do not match.')
      return
    }
    if (currentPassword === newPassword) {
      setErrorMsg('New password cannot be the same as your current password.')
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('authToken') || currentUser?.token
      const response = await fetch('/api/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccessMsg('Your password has been successfully updated!')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')

        if (data.token) {
          localStorage.setItem('authToken', data.token)
        }
        if (data.user) {
          localStorage.setItem('currentUser', JSON.stringify(data.user))
        }
        if (onPasswordChanged) {
          onPasswordChanged(data)
        }

        setTimeout(() => {
          onClose()
        }, 1800)
      } else {
        setErrorMsg(data.error || 'Failed to update password. Please check your credentials.')
      }
    } catch (err) {
      console.error('Password change error:', err)
      setErrorMsg('Network error: Could not reach the server. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Staff password reset handler (for executive admin)
  const handleStaffPasswordReset = async (e) => {
    e.preventDefault()
    setStaffErrorMsg('')
    setStaffSuccessMsg('')

    if (!selectedStaffUser) {
      setStaffErrorMsg('Please select a staff account to reset.')
      return
    }
    if (!staffNewPassword) {
      setStaffErrorMsg('Please enter a new password for the staff account.')
      return
    }
    if (staffNewPassword.length < 6) {
      setStaffErrorMsg('Password must be at least 6 characters long.')
      return
    }
    if (staffNewPassword !== staffConfirmPassword) {
      setStaffErrorMsg('New password and confirmation password do not match.')
      return
    }

    setIsSubmittingStaff(true)
    try {
      const token = localStorage.getItem('authToken') || currentUser?.token
      const response = await fetch(`/api/users/${selectedStaffUser.username}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          newPassword: staffNewPassword,
          confirmPassword: staffConfirmPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        setStaffSuccessMsg(data.message || `Password for ${selectedStaffUser.username} successfully updated!`)
        setStaffNewPassword('')
        setStaffConfirmPassword('')
        setSelectedStaffUser(null)
      } else {
        setStaffErrorMsg(data.error || 'Failed to reset staff password.')
      }
    } catch (err) {
      console.error('Staff password reset error:', err)
      setStaffErrorMsg('Network error: Could not reach the server.')
    } finally {
      setIsSubmittingStaff(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Account Security</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                Update passwords for authorized personnel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Navigation if Executive Admin */}
        {isExecutiveAdmin && (
          <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/40 px-4 sm:px-6 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('self')}
              className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
                activeTab === 'self'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              My Password ({currentUser?.username})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('office')}
              className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === 'office'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <span>Office Staff Personnel</span>
              <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.2 rounded font-extrabold uppercase">
                Admin
              </span>
            </button>
          </div>
        )}

        {/* User context badge */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-indigo-50/50 dark:bg-indigo-950/20 border-b border-indigo-100/60 dark:border-indigo-900/30 flex items-center justify-between text-xs">
          <div className="truncate mr-2">
            <span className="text-slate-500 dark:text-slate-400">Logged in as: </span>
            <strong className="text-slate-800 dark:text-slate-200 font-bold">{currentUser?.name}</strong>
            <span className="text-slate-400 font-mono ml-1">({currentUser?.username})</span>
          </div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full shrink-0">
            {currentUser?.role} Office
          </span>
        </div>

        {/* Modal Body: Tab 1 - Self Password Change */}
        {activeTab === 'self' && (
          <form onSubmit={handleSelfPasswordChange} className="p-4 sm:p-6 space-y-4">
            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <svg className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <svg className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>{successMsg}</span>
              </div>
            )}

            {/* Current Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Current Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
                >
                  {showCurrent ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* New Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min. 6 characters)"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
                >
                  {showNew ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Confirm New Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
                >
                  {showConfirm ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Live requirement checklist */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/60 dark:border-slate-800/60 space-y-1 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className={newPassword.length >= 6 ? 'text-emerald-500' : 'text-slate-400'}>
                  {newPassword.length >= 6 ? '✓' : '•'}
                </span>
                <span className={newPassword.length >= 6 ? 'text-slate-700 dark:text-slate-200 font-medium' : 'text-slate-500'}>
                  At least 6 characters long
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={newPassword && confirmPassword && newPassword === confirmPassword ? 'text-emerald-500' : 'text-slate-400'}>
                  {newPassword && confirmPassword && newPassword === confirmPassword ? '✓' : '•'}
                </span>
                <span className={newPassword && confirmPassword && newPassword === confirmPassword ? 'text-slate-700 dark:text-slate-200 font-medium' : 'text-slate-500'}>
                  Passwords match
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-500/20 disabled:opacity-50 cursor-pointer transition-all flex items-center gap-2"
              >
                {isSubmitting && (
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                )}
                <span>Update Password</span>
              </button>
            </div>
          </form>
        )}

        {/* Modal Body: Tab 2 - Executive Office Staff Reset */}
        {activeTab === 'office' && isExecutiveAdmin && (
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Staff Personnel in {currentUser?.role} Office
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Assign fresh passwords when new staff assistants take over or rotate duty.
              </p>
            </div>

            {/* Staff Error / Success */}
            {staffErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300">
                {staffErrorMsg}
              </div>
            )}
            {staffSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300">
                {staffSuccessMsg}
              </div>
            )}

            {/* List of Office Users */}
            {isLoadingOfficeUsers ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading office accounts...</div>
            ) : (
              <div className="space-y-2">
                {officeUsers.map((user) => {
                  const isSelf = user.username === currentUser.username
                  const isSelected = selectedStaffUser?.username === user.username
                  return (
                    <div
                      key={user.username}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-xs font-bold text-slate-800 dark:text-slate-200">{user.name}</strong>
                          {isSelf && (
                            <span className="text-[9px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded font-extrabold uppercase">
                              You
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">User: {user.username} • {user.role}</span>
                      </div>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStaffUser(isSelected ? null : user)
                            setStaffErrorMsg('')
                            setStaffSuccessMsg('')
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isSelected ? 'Cancel' : 'Set New Password'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Selected Staff Reset Form */}
            {selectedStaffUser && (
              <form onSubmit={handleStaffPasswordReset} className="p-4 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    Set New Password for {selectedStaffUser.name} ({selectedStaffUser.username})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedStaffUser(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showStaffNew ? 'text' : 'password'}
                      required
                      value={staffNewPassword}
                      onChange={(e) => setStaffNewPassword(e.target.value)}
                      placeholder="Enter new password for staff assistant"
                      className="w-full pl-3 pr-10 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffNew(!showStaffNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs cursor-pointer"
                    >
                      {showStaffNew ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={staffConfirmPassword}
                    onChange={(e) => setStaffConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedStaffUser(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingStaff}
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSubmittingStaff && (
                      <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    )}
                    <span>Save Staff Password</span>
                  </button>
                </div>
              </form>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
