import { useState, useEffect, useMemo } from 'react'
import CustomDatePicker from '../Dashboard/components/CustomDatePicker'
import ThemeToggle from './ThemeToggle'
import LanguageSwitcher from './LanguageSwitcher'
import {
  TRANSLATIONS,
  PROVINCES_LOCALIZED,
  DISTRICTS_LOCALIZED,
  OFFICER_NAMES_LOCALIZED
} from '../utils/translations'
import {
  TIME_SLOTS,
  PROVINCES_AND_DISTRICTS,
  SRI_LANKA_PROVINCES,
  MINISTERIAL_OFFICERS,
  formatTime,
  generateRefNo,
  isSlotOverlappingAppointment
} from '../utils/sriLankaData'

export default function CitizenBookingView({ onNavigateToAdmin, isEmbed = false }) {
  // Trilingual Language state: 'en' | 'si' | 'ta'
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('portal_language') || 'en'
    } catch {
      return 'en'
    }
  })

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en

  const handleLangChange = (newLang) => {
    setLang(newLang)
    try {
      localStorage.setItem('portal_language', newLang)
    } catch {
      // ignore
    }
  }

  // Officer selection
  const [selectedOfficer, setSelectedOfficer] = useState('Secretary')

  // Schedules and booked slots from backend
  const [scheduleByRole, setScheduleByRole] = useState({})
  const [unavailableByRole, setUnavailableByRole] = useState({})
  const [bookedSlots, setBookedSlots] = useState([])
  const [loadingSchedule, setLoadingSchedule] = useState(true)

  // Form input states
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [reason, setReason] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [nic, setNic] = useState('')
  const [district, setDistrict] = useState('')
  const [province, setProvince] = useState('')
  const [council, setCouncil] = useState('')
  const [gsDivision, setGsDivision] = useState('')
  const [address, setAddress] = useState('')
  const [postalCode, setPostalCode] = useState('')

  // UI Dropdowns & validation states
  //const [showDatePicker, setShowDatePicker] = useState(false)
  const [showProvinceDropdown, setShowProvinceDropdown] = useState(false)
  const [showDistrictDropdown, setShowDistrictDropdown] = useState(false)
  //const [showTimeDropdown, setShowTimeDropdown] = useState(false)

  const [formError, setFormError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [nicError, setNicError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Success Confirmation State
  const [confirmedBooking, setConfirmedBooking] = useState(null)
  const [copiedRef, setCopiedRef] = useState(false)

  // Fetch public allowed schedule, unavailable dates, and booked slots
  useEffect(() => {
    const fetchPublicData = async () => {
      setLoadingSchedule(true)
      try {
        const [schedRes, slotsRes, unavailRes] = await Promise.all([
          fetch('/api/schedule'),
          fetch('/api/appointments/booked-slots'),
          fetch('/api/schedule/unavailable')
        ])

        if (schedRes.ok) {
          const schedData = await schedRes.json()
          setScheduleByRole(schedData)
        }
        if (slotsRes.ok) {
          const slotsData = await slotsRes.json()
          setBookedSlots(slotsData)
        }
        if (unavailRes.ok) {
          const unavailData = await unavailRes.json()
          setUnavailableByRole(unavailData)
        }
      } catch (err) {
        console.error("Error fetching public schedule:", err)
      } finally {
        setLoadingSchedule(false)
      }
    }
    fetchPublicData()
  }, [])

  // Default upcoming Mondays if backend schedule is empty or still loading
  const defaultPublicDays = useMemo(() => {
    const mondays = []
    const today = new Date()
    let daysAhead = (1 - today.getDay() + 7) % 7
    if (daysAhead === 0) {
      daysAhead = 7
    }
    const start = new Date(today)
    start.setDate(today.getDate() + daysAhead)
    for (let i = 0; i < 12; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i * 7)
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      mondays.push(`${year}-${month}-${day}`)
    }
    return mondays
  }, [])

  // Allowed & unavailable dates for the currently selected officer
  const allowedDates = useMemo(() => {
    const datesFromBackend = scheduleByRole[selectedOfficer]
    if (datesFromBackend && datesFromBackend.length > 0) {
      return datesFromBackend
    }
    const unavails = (unavailableByRole[selectedOfficer] || []).map(u => (typeof u === 'string' ? u : u?.date))
    return defaultPublicDays.filter(d => !unavails.includes(d))
  }, [scheduleByRole, selectedOfficer, unavailableByRole, defaultPublicDays])

  const unavailableDates = unavailableByRole[selectedOfficer] || []

  // When officer changes, clear date and time if previously selected date is not allowed or unavailable
  const handleOfficerChange = (officerRole) => {
    setSelectedOfficer(officerRole)
    const officerBackendDates = scheduleByRole[officerRole]
    const officerDates = (officerBackendDates && officerBackendDates.length > 0) ? officerBackendDates : defaultPublicDays
    const newOfficerUnavail = (unavailableByRole[officerRole] || []).map(u => (typeof u === 'string' ? u : u?.date))

    const isMon = date ? (new Date(date + 'T00:00:00').getDay() === 1) : false
    const isAllowedForNewOfficer = (officerDates.includes(date) || isMon) && !newOfficerUnavail.includes(date)

    if (!isAllowedForNewOfficer) {
      setDate('')
      setTime('')
    } else if (officerRole === 'Minister' && time) {
      const [h] = time.split(':').map(Number)
      if (h >= 13) {
        setTime('')
      }
    }
  }

  // Check which booked appointment overlaps with a specific time slot (taking custom durations into account)
  const getSlotBookingInfo = (slotValue) => {
    if (!date) return null
    return bookedSlots.find(b => {
      if (b.officer !== selectedOfficer || b.date !== date) return false
      return isSlotOverlappingAppointment(slotValue, 15, b.time, b.duration || 15)
    })
  }

  // Check if a specific time slot is already booked or overlaps with an extended appointment
  const isSlotBooked = (slotValue) => {
    return Boolean(getSlotBookingInfo(slotValue))
  }

  // Morning slots (09:00 - 12:30)
  const morningSlots = TIME_SLOTS.filter(s => {
    const [h] = s.value.split(':').map(Number)
    return h < 13
  })

  // Afternoon slots (13:00 - 17:00)
  const afternoonSlots = TIME_SLOTS.filter(s => {
    const [h] = s.value.split(':').map(Number)
    return h >= 13
  })

  // Human-readable date label
  const formatDisplayDate = (dStr) => {
    if (!dStr) return ''
    try {
      const d = new Date(dStr + 'T00:00:00')
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    } catch {
      return dStr
    }
  }

  // Calculate available time slots for selected date & officer (30 min conflict gap)
  const getAvailableTimeSlots = () => {
    if (!date) return []

    return TIME_SLOTS.filter(slot => !isSlotBooked(slot.value))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setPhoneError('')
    setNicError('')
    setEmailError('')

    // Basic required check
    if (!name.trim() || !phone.trim() || !reason.trim() || !date || !time ||
      !nic.trim() || !district.trim() || !province.trim() || !council.trim() ||
      !address.trim()) {
      setFormError(t.errors.requiredFields)
      return
    }

    let hasValidationError = false

    // NIC / Passport validation (Sri Lanka format)
    const nicRegex = /^(?:\d{9}[vVxX]|\d{12}|[a-zA-Z]{1,2}\d{6,8})$/
    if (!nicRegex.test(nic.trim())) {
      setNicError(t.errors.nicInvalid)
      hasValidationError = true
    }

    // Sri Lankan Phone validation strictly
    const cleanPhone = phone.replace(/[\s\-()]/g, '')
    const slPhoneRegex = /^(?:0|(?:\+94|0094|94))[1-9]\d{8}$/
    if (!slPhoneRegex.test(cleanPhone)) {
      setPhoneError(t.errors.phoneInvalid)
      hasValidationError = true
    }

    // Optional Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (email.trim() && !emailRegex.test(email.trim())) {
      setEmailError(t.errors.emailInvalid)
      hasValidationError = true
    }

    if (hasValidationError) {
      setFormError(t.errors.generalFormError)
      return
    }

    // Date availability check - Citizens cannot book on dates when the officer is unavailable
    const unavailList = (unavailableByRole[selectedOfficer] || []).map(u => typeof u === 'string' ? u : u?.date)
    if (unavailList.includes(date)) {
      const offName = OFFICER_NAMES_LOCALIZED[selectedOfficer]?.[lang] || selectedOfficer
      setFormError(t.errors.officerUnavailable.replace('{officer}', offName).replace('{date}', date))
      return
    }

    const todayStr = (() => {
      const d = new Date()
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    })()

    if (date <= todayStr) {
      setFormError(t.errors.advanceNotice24h)
      return
    }

    // Check if the selected date is a valid public day:
    // It is valid if explicitly in allowedDates, OR if it's a Monday (and not marked unavailable)
    const dateObj = new Date(date + 'T00:00:00')
    const isMonday = dateObj.getDay() === 1
    const isValidPublicDay = (allowedDates.length > 0 ? allowedDates.includes(date) : isMonday) || (isMonday && !unavailList.includes(date))

    if (!isValidPublicDay) {
      setFormError(t.errors.publicDayOnly)
      return
    }

    // Minister morning session only check
    if (selectedOfficer === 'Minister') {
      const [h] = time.split(':').map(Number)
      if (h >= 13) {
        setFormError(t.errors.ministerMorningOnly)
        return
      }
    }

    // Double-booking conflict check taking custom appointment duration into account
    const conflict = bookedSlots.some(b => {
      if (b.officer !== selectedOfficer || b.date !== date) return false
      return isSlotOverlappingAppointment(time, 15, b.time, b.duration || 15)
    })

    if (conflict) {
      setFormError(t.errors.conflict)
      return
    }

    // Fast local check: prevent the same NIC from booking again within 10 minutes
    try {
      const lastBookingStr = localStorage.getItem('last_citizen_booking')
      if (lastBookingStr) {
        const lastBooking = JSON.parse(lastBookingStr)
        const tenMinutes = 10 * 60 * 1000
        if (Date.now() - lastBooking.timestamp < tenMinutes) {
          if (lastBooking.nic === nic.trim().toUpperCase()) {
            const bookedOffName = OFFICER_NAMES_LOCALIZED[lastBooking.officer]?.[lang] || lastBooking.officer
            setFormError(t.errors.cooldown.replace('{officer}', bookedOffName))
            return
          }
        } else {
          localStorage.removeItem('last_citizen_booking')
        }
      }
    } catch {
      // Ignore localStorage read errors
    }

    setIsSubmitting(true)

    const refNo = generateRefNo()
    const payload = {
      id: Date.now(),
      meetingType: 'Public Consultation',
      name: name.trim(),
      reason: reason.trim(),
      phone: phone.trim(),
      email: email.trim(),
      date: date,
      time: formatTime(time),
      duration: 15,
      status: 'Pending',
      refNo: refNo,
      nic: nic.trim(),
      district: district.trim(),
      province: province.trim(),
      council: council.trim(),
      gsDivision: gsDivision.trim(),
      address: address.trim(),
      postalCode: postalCode.trim(),
      officer: selectedOfficer
    }

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        const result = await response.json()
        setConfirmedBooking(result)
        // Refresh booked slots in background
        setBookedSlots(prev => [...prev, { date: payload.date, time: payload.time, officer: payload.officer }])
        // Record booking in localStorage for fast pre-submission check
        try {
          localStorage.setItem('last_citizen_booking', JSON.stringify({
            nic: payload.nic.toUpperCase(),
            officer: payload.officer,
            timestamp: Date.now()
          }))
        } catch {
          // Ignore localStorage write errors
        }
      } else {
        const errData = await response.json()
        const rawErr = errData.error || ""
        if (rawErr.startsWith("You have already placed an appointment for")) {
          const match = rawErr.match(/for\s+(.*)\.?$/)
          const matchedOff = match ? match[1].replace('.', '').trim() : ""
          const bookedOffName = OFFICER_NAMES_LOCALIZED[matchedOff]?.[lang] || matchedOff
          setFormError(t.errors.cooldown.replace('{officer}', bookedOffName))
        } else {
          setFormError(rawErr || t.errors.generalFormError)
        }
      }
    } catch (err) {
      console.error("Booking error:", err)
      setFormError(t.errors.networkError)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setName('')
    setPhone('')
    setEmail('')
    setReason('')
    setDate('')
    setTime('')
    setNic('')
    setDistrict('')
    setProvince('')
    setCouncil('')
    setGsDivision('')
    setAddress('')
    setPostalCode('')
    setFormError('')
    setPhoneError('')
    setNicError('')
    setEmailError('')
    setConfirmedBooking(null)
  }

  const copyRefNo = () => {
    if (confirmedBooking?.refNo) {
      navigator.clipboard.writeText(confirmedBooking.refNo)
      setCopiedRef(true)
      setTimeout(() => setCopiedRef(false), 2500)
    }
  }

  // ──────────────────────────────────────────────────────────────────────────
  // VIEW: Official Booking Confirmation Receipt
  // ──────────────────────────────────────────────────────────────────────────
  if (confirmedBooking) {
    const designatedOfficerName = OFFICER_NAMES_LOCALIZED[confirmedBooking.officer]?.[lang] || confirmedBooking.officer

    return (
      <div className={`w-full max-w-3xl mx-auto p-4 sm:p-6 animate-in zoom-in-95 duration-200 ${isEmbed ? '' : 'my-8'}`}>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">

          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-5 sm:p-8 text-white text-center relative">
            <div className="flex justify-end mb-3 sm:mb-0 sm:absolute sm:top-4 sm:right-4">
              <LanguageSwitcher currentLang={lang} onChangeLang={handleLangChange} />
            </div>
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              <svg className="w-7 h-7 sm:w-8 sm:h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight">{t.receiptReceived}</h2>
            <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-md mx-auto">
              {t.receiptSubtitle}
            </p>
          </div>

          {/* Body Content */}
          <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">

            {/* Reference Number Card */}
            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  {t.refNoLabel}
                </span>
                <span className="text-xl sm:text-2xl font-black font-mono text-indigo-650 dark:text-indigo-400 tracking-wider">
                  {confirmedBooking.refNo}
                </span>
              </div>
              <button
                type="button"
                onClick={copyRefNo}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                {copiedRef ? (
                  <>
                    <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{t.copied}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>{t.copyRef}</span>
                  </>
                )}
              </button>
            </div>

            {/* Schedule & Office Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {t.summaryTitle}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">{t.designatedOffice}</span>
                  <strong className="text-slate-850 dark:text-white text-sm font-semibold">{designatedOfficerName}</strong>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">{t.dateTimeLabel}</span>
                  <strong className="text-indigo-650 dark:text-indigo-400 text-sm font-semibold">
                    {confirmedBooking.date} at {confirmedBooking.time}
                  </strong>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">{t.citizenNameLabel}</span>
                  <span className="text-slate-800 dark:text-white font-medium">{confirmedBooking.name}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">{t.nicSummaryLabel}</span>
                  <span className="font-mono text-slate-800 dark:text-white font-medium">{confirmedBooking.nic}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/80 sm:col-span-2">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">{t.purposeLabel}</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">{confirmedBooking.reason}</p>
                </div>
              </div>
            </div>

            {/* Notice Alert */}
            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <svg className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{t.instructionsTitle}</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed text-amber-850 dark:text-amber-300">
                {t.instructionsList.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ul>
            </div>

            {/* Actions */}
            <div className="pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="w-full py-3.5 px-5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{t.bookAnotherButton}</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>

          </div>
        </div>
      </div>
    )
  }

  // ──────────────────────────────────────────────────────────────────────────
  // VIEW: Public Citizen Booking Form
  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen w-full bg-slate-50 dark:bg-slate-950 font-sans antialiased text-slate-800 dark:text-slate-100 transition-colors duration-300 ${isEmbed ? 'p-2' : ''}`}>

      {/* Top Navbar for Public Portal (Hidden when embedded inside ministry iframe) */}
      {!isEmbed && (
        <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 transition-colors">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white flex items-center justify-center font-bold text-sm sm:text-base shadow-sm shrink-0">
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                {t.ministryTitle}
              </h1>
              <p className="text-[9px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                {t.ministrySubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <LanguageSwitcher currentLang={lang} onChangeLang={handleLangChange} />
            <ThemeToggle />
            {onNavigateToAdmin && (
              <button
                type="button"
                onClick={onNavigateToAdmin}
                className="px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200/60 dark:border-slate-700"
                title="Administrative Access for Ministry Officers"
              >
                <svg className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span className="hidden sm:inline">{t.officerLogin}</span>
              </button>
            )}
          </div>
        </header>
      )}

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">

        {/* Title Header with Language Switcher */}
        <div className="text-center space-y-3 mb-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
              <span>{t.publicDayBadge}</span>
            </div>
            <LanguageSwitcher currentLang={lang} onChangeLang={handleLangChange} />
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.portalHeading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            {t.portalDescription}
          </p>
        </div>

        {/* Booking Card Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl sm:rounded-3xl shadow-sm overflow-visible">
          <form onSubmit={handleSubmit} className="p-4 sm:p-8 space-y-5 sm:space-y-6">

            {/* Section 1: Officer Selection */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                <span>{t.step1Title}</span>
                <span className="text-[10px] text-slate-400 normal-case font-normal">{t.step1Subtitle}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {MINISTERIAL_OFFICERS.map((officer) => {
                  const isSelected = selectedOfficer === officer.role
                  const officerInfo = t.officers[officer.role] || {}
                  const officerTitle = officerInfo.title || officer.title
                  const officerBadge = officerInfo.badge || officer.badge
                  const officerDesc = officerInfo.description || officer.description
                  const officerScheduleNote = officerInfo.scheduleNote || officer.scheduleNote

                  return (
                    <button
                      key={officer.role}
                      type="button"
                      onClick={() => handleOfficerChange(officer.role)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/30 dark:bg-slate-950/20'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}>
                            {officerBadge}
                          </span>
                          <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'
                          }`}>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mt-1">
                          {officerTitle}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {officerDesc}
                        </p>
                        {officerScheduleNote && (
                          <div className={`mt-2.5 pt-2 border-t text-[10px] font-bold flex items-center gap-1 ${
                            officer.morningOnly
                              ? 'text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-900/40'
                              : 'text-purple-700 dark:text-purple-300 border-purple-200/60 dark:border-purple-900/40'
                          }`}>
                            <span>{officer.morningOnly ? '☀️' : '🗓️'}</span>
                            <span>{officerScheduleNote}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Section 2: Date & Time Schedule Selection */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                  <span>{t.step2Title}</span>
                  <span className="text-[10px] font-normal px-2.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60">
                    {t.publicDayBadge}
                  </span>
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {date ? `${t.step2DateStep.replace('*', '').trim()}: ${date}` : t.selectDateFirst}
                </span>
              </div>

              {/* Notice of Officer Unavailability Banner */}
              {unavailableDates.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200 shadow-2xs">
                  <span className="text-base shrink-0">📢</span>
                  <div className="space-y-1">
                    <div className="font-extrabold flex items-center gap-2">
                      <span>Public Day Notice: {OFFICER_NAMES_LOCALIZED[selectedOfficer]?.[lang] || selectedOfficer}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200/70 dark:bg-rose-900/70 text-rose-800 dark:text-rose-200">
                        {unavailableDates.length} exception(s)
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-800/90 dark:text-rose-300/90">
                      The {OFFICER_NAMES_LOCALIZED[selectedOfficer]?.[lang] || selectedOfficer} is unavailable on:
                    </p>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {unavailableDates.map(u => {
                        const d = typeof u === 'string' ? u : u.date
                        const r = typeof u === 'object' && u.reason ? u.reason : null
                        return (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                          >
                            <span>🚫 {d}</span>
                            {r && <span className="font-normal opacity-80">({r})</span>}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 2-Column Responsive Layout for Calendar & Time Slots */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 bg-slate-50/50 dark:bg-slate-950/30 p-3 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/70 dark:border-slate-800/70">

                {/* Left Column: Interactive Calendar (lg:col-span-6) */}
                <div className="lg:col-span-6 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center text-[10px] font-black">1</span>
                      {t.step2DateStep}
                    </span>
                    {date && (
                      <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                        {formatDisplayDate(date)}
                      </span>
                    )}
                  </div>

                  {loadingSchedule ? (
                    <div className="text-xs text-slate-400 py-12 text-center">{t.loadingSchedule}</div>
                  ) : (
                    <CustomDatePicker
                      allowedDates={allowedDates}
                      unavailableDates={unavailableDates}
                      value={date}
                      allowAnyDate={false}
                      onChange={(d) => {
                        setDate(d)
                        setTime('')
                      }}
                    />
                  )}
                </div>

                {/* Right Column: Time Slots (lg:col-span-6) */}
                <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
                  <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex-1">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-black">2</span>
                        {t.step2TimeStep}
                      </span>
                      {time && (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full">
                          {formatTime(time)}
                        </span>
                      )}
                    </div>

                    {!date ? (
                      <div className="py-12 px-4 text-center space-y-3">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-xs">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          {t.selectDateFirst}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Morning Sessions */}
                        <div>
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-2">
                            ☀️ {t.morningSession}
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {morningSlots.map(slot => {
                              const booking = getSlotBookingInfo(slot.value)
                              const booked = Boolean(booking)
                              const isSelected = time === slot.value
                              const tooltip = booked
                                ? `${slot.label} (${t.timeSlotBooked})`
                                : `Select ${slot.label}`
                              return (
                                <button
                                  key={slot.value}
                                  type="button"
                                  disabled={booked}
                                  onClick={() => setTime(slot.value)}
                                  title={tooltip}
                                  className={`py-2 px-2 rounded-xl text-xs font-semibold text-center transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white font-extrabold shadow-sm shadow-indigo-500/30 ring-2 ring-indigo-400 scale-[1.02]'
                                      : booked
                                        ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 line-through cursor-not-allowed opacity-50 border border-transparent'
                                        : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-600'
                                  }`}
                                >
                                  <span>{slot.label}</span>
                                  {booked && (
                                    <span className="text-[9px] no-underline font-medium text-rose-500 dark:text-rose-400 leading-none mt-0.5">
                                      {t.timeSlotBooked}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        {/* Afternoon Sessions */}
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                              🌤️ {t.afternoonSession}
                            </span>
                            {selectedOfficer === 'Minister' && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                {t.ministerMorningOnlyNote.split('.')[0]}
                              </span>
                            )}
                          </div>

                          {selectedOfficer === 'Minister' ? (
                            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                              <span className="text-base shrink-0 mt-0.5">☀️</span>
                              <div className="leading-relaxed">
                                {t.ministerMorningOnlyNote}
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              {afternoonSlots.map(slot => {
                                const booking = getSlotBookingInfo(slot.value)
                                const booked = Boolean(booking)
                                const isSelected = time === slot.value
                                const tooltip = booked
                                  ? `${slot.label} (${t.timeSlotBooked})`
                                  : `Select ${slot.label}`
                                return (
                                  <button
                                    key={slot.value}
                                    type="button"
                                    disabled={booked}
                                    onClick={() => setTime(slot.value)}
                                    title={tooltip}
                                    className={`py-2 px-2 rounded-xl text-xs font-semibold text-center transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                                      isSelected
                                        ? 'bg-indigo-600 text-white font-extrabold shadow-sm shadow-indigo-500/30 ring-2 ring-indigo-400 scale-[1.02]'
                                        : booked
                                          ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 line-through cursor-not-allowed opacity-50 border border-transparent'
                                          : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-600'
                                    }`}
                                  >
                                    <span>{slot.label}</span>
                                    {booked && (
                                      <span className="text-[9px] no-underline font-medium text-rose-500 dark:text-rose-400 leading-none mt-0.5">
                                        {t.timeSlotBooked}
                                      </span>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Selected Slot Summary Card */}
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
                    {date && time ? (
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/80 flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div className="text-xs">
                          <span className="font-extrabold text-emerald-800 dark:text-emerald-300 block">
                            {t.timeSlotSelected}
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {formatDisplayDate(date)} at {formatTime(time)} ({OFFICER_NAMES_LOCALIZED[selectedOfficer]?.[lang] || selectedOfficer})
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                        <span>⚠️ {t.selectDateFirst}</span>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            </div>

            {/* Section 3: Citizen Profile & Contact Details */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b border-slate-100 dark:border-slate-800 pb-2">
                {t.step3Title}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.fullNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t.fullNamePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                  />
                </div>

                {/* NIC / Passport */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.nicLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t.nicPlaceholder}
                    value={nic}
                    onChange={(e) => {
                      setNic(e.target.value)
                      if (nicError) setNicError('')
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border ${
                      nicError ? 'border-rose-500 focus:ring-rose-500/20' : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
                    } bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all text-sm`}
                  />
                  {nicError && (
                    <p className="text-[11px] text-rose-500 font-medium">{nicError}</p>
                  )}
                </div>

                {/* Contact Number */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder={t.phonePlaceholder}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value)
                      if (phoneError) setPhoneError('')
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border ${
                      phoneError ? 'border-rose-500 focus:ring-rose-500/20' : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
                    } bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all text-sm`}
                  />
                  {phoneError ? (
                    <p className="text-[11px] text-rose-500 font-medium">{phoneError}</p>
                  ) : (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                      {t.phoneHelper}
                    </span>
                  )}
                </div>

                {/* Email Address (Optional) */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.emailLabel}
                  </label>
                  <input
                    type="email"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (emailError) setEmailError('')
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border ${
                      emailError ? 'border-rose-500 focus:ring-rose-500/20' : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
                    } bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all text-sm`}
                  />
                  {emailError && (
                    <p className="text-[11px] text-rose-500 font-medium">{emailError}</p>
                  )}
                </div>
              </div>

              {/* Purpose of Visit */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t.reasonLabel}
                </label>
                <textarea
                  required
                  placeholder={t.reasonPlaceholder}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                />
              </div>
            </div>

            {/* Section 4: Regional & Address Details */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b border-slate-100 dark:border-slate-800 pb-2">
                4. Regional Administration Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Province Dropdown */}
                <div className="space-y-1 relative">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.provinceLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowProvinceDropdown(!showProvinceDropdown)}
                    className="w-full text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex items-center justify-between text-sm cursor-pointer hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <span>{province ? (PROVINCES_LOCALIZED[province]?.[lang] ? `${PROVINCES_LOCALIZED[province][lang]} (${province})` : province) : t.selectProvince}</span>
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showProvinceDropdown && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl max-h-48 overflow-y-auto p-1.5">
                      {SRI_LANKA_PROVINCES.map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => {
                            setProvince(prov)
                            setDistrict('')
                            setShowProvinceDropdown(false)
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            province === prov
                              ? 'bg-indigo-600 text-white font-bold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {PROVINCES_LOCALIZED[prov]?.[lang] ? `${PROVINCES_LOCALIZED[prov][lang]} (${prov})` : prov}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* District Dropdown */}
                <div className="space-y-1 relative">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.districtLabel}
                  </label>
                  <button
                    type="button"
                    disabled={!province}
                    onClick={() => setShowDistrictDropdown(!showDistrictDropdown)}
                    className="w-full text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex items-center justify-between text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <span>{district ? (DISTRICTS_LOCALIZED[district]?.[lang] ? `${DISTRICTS_LOCALIZED[district][lang]} (${district})` : district) : (province ? t.selectDistrict : t.selectProvinceFirst)}</span>
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showDistrictDropdown && province && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl max-h-48 overflow-y-auto p-1.5">
                      {(PROVINCES_AND_DISTRICTS[province] || []).map((dist) => (
                        <button
                          key={dist}
                          type="button"
                          onClick={() => {
                            setDistrict(dist)
                            setShowDistrictDropdown(false)
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            district === dist
                              ? 'bg-indigo-600 text-white font-bold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {DISTRICTS_LOCALIZED[dist]?.[lang] ? `${DISTRICTS_LOCALIZED[dist][lang]} (${dist})` : dist}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Divisional Secretariat / Council */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.councilLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t.councilPlaceholder}
                    value={council}
                    onChange={(e) => setCouncil(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                  />
                </div>

                {/* Grama Niladhari Division */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.gsDivisionLabel}
                  </label>
                  <input
                    type="text"
                    placeholder={t.gsDivisionPlaceholder}
                    value={gsDivision}
                    onChange={(e) => setGsDivision(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Permanent Address & Postal Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.addressLabel}
                  </label>
                  <input
                    type="text"
                    placeholder={t.addressPlaceholder}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.postalCodeLabel}
                  </label>
                  <input
                    type="text"
                    placeholder={t.postalCodePlaceholder}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 transition-all text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Error Message */}
            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{formError}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-md hover:shadow-indigo-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>{t.submittingButton}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{t.submitButton}</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center mt-2.5">
                {t.privacyNote}
              </p>
            </div>

          </form>
        </div>

      </main>

      {/* Footer */}
      {!isEmbed && (
        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
          <p>&copy; {new Date().getFullYear()} {t.ministryTitle}. All official appointment rights reserved.</p>
        </footer>
      )}

    </div>
  )
}
