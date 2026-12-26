
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './App.css'

type Application = {
  id: number
  company: string
  role: string
  date: string
  status: string
  initials: string
  location: string
  salary: string
  recruiter?: string
  recruiterEmail?: string
  recruiterPhone?: string
  followUpDate?: string
  notes?: string
  createdAt?: number
  updatedAt?: number
}

type Interview = {
  id: number
  company: string
  role: string
  date: string
  time: string
  type: string
  location: string
  status: string
  notes: string
}

type CompanySummary = {
  name: string
  applications: Application[]
  interviews: Interview[]
  offers: number
  rejected: number
  latestDate: number
  roles: string[]
  locations: string[]
}

const STORAGE_KEY = 'careerpilot-applications'
const UPDATED_COUNT_KEY = 'careerpilot-updated-count'
const INTERVIEW_STORAGE_KEY = 'careerpilot-interviews'
const NOTIFICATIONS_ENABLED_KEY = 'careerpilot-notifications-enabled'
const NOTIFIED_REMINDERS_KEY = 'careerpilot-notified-reminders'

const initialApplications: Application[] = [
  {
    id: 1,
    company: 'Google',
    role: 'Software Engineer',
    date: 'Dec 10, 2026',
    status: 'Interview',
    initials: 'G',
    location: 'Bengaluru',
    salary: '₹8 LPA',
  },
  {
    id: 2,
    company: 'Microsoft',
    role: 'Frontend Developer',
    date: 'Dec 09, 2026',
    status: 'Applied',
    initials: 'M',
    location: 'Hyderabad',
    salary: '₹7 LPA',
  },
  {
    id: 3,
    company: 'Amazon',
    role: 'Backend Developer',
    date: 'Dec 08, 2026',
    status: 'Under Review',
    initials: 'A',
    location: 'Bengaluru',
    salary: '₹9 LPA',
  },
  {
    id: 4,
    company: 'Infosys',
    role: 'System Engineer',
    date: 'Dec 06, 2026',
    status: 'Rejected',
    initials: 'I',
    location: 'Chennai',
    salary: '₹4 LPA',
  },
]

const emptyForm = {
  company: '',
  role: '',
  location: '',
  salary: '',
  date: '',
  status: 'Applied',
  recruiter: '',
  recruiterEmail: '',
  recruiterPhone: '',
  followUpDate: '',
  notes: '',
}

const emptyInterviewForm = {
  company: '',
  role: '',
  date: '',
  time: '',
  type: 'Online',
  location: '',
  status: 'Scheduled',
  notes: '',
}

function loadApplications(): Application[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Could not load saved applications:', error)
  }
  return initialApplications
}

function loadUpdatedCount(): number {
  try {
    const saved = localStorage.getItem(UPDATED_COUNT_KEY)
    if (saved !== null) {
      const parsed = Number(saved)
      if (Number.isInteger(parsed) && parsed >= 0) return parsed
    }
  } catch (error) {
    console.error('Could not load update count:', error)
  }
  return 0
}

function loadInterviews(): Interview[] {
  try {
    const saved = localStorage.getItem(INTERVIEW_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Could not load saved interviews:', error)
  }
  return []
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
}

function getInputDate(date: string): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''

  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatInterviewDate(date: string): string {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
}

function dateValue(date: string): number {
  const parsed = new Date(date).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')

  const [applications, setApplications] =
    useState<Application[]>(loadApplications)
  const [updatedCount, setUpdatedCount] = useState(loadUpdatedCount)
  const [interviews, setInterviews] =
    useState<Interview[]>(loadInterviews)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  )
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    try {
      return localStorage.getItem(NOTIFICATIONS_ENABLED_KEY) === 'true'
    } catch {
      return false
    }
  })

  const [interviewSearch, setInterviewSearch] = useState('')
  const [interviewFilter, setInterviewFilter] = useState('All')
  const [companySearch, setCompanySearch] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [selectedApplication, setSelectedApplication] =
    useState<Application | null>(null)

  const [showInterviewForm, setShowInterviewForm] = useState(false)
  const [editingInterviewId, setEditingInterviewId] =
    useState<number | null>(null)
  const [interviewFormData, setInterviewFormData] =
    useState(emptyInterviewForm)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications))
    } catch (error) {
      console.error('Could not save applications:', error)
    }
  }, [applications])

  useEffect(() => {
    try {
      localStorage.setItem(UPDATED_COUNT_KEY, String(updatedCount))
    } catch (error) {
      console.error('Could not save update count:', error)
    }
  }, [updatedCount])

  useEffect(() => {
    try {
      localStorage.setItem(
        INTERVIEW_STORAGE_KEY,
        JSON.stringify(interviews)
      )
    } catch (error) {
      console.error('Could not save interviews:', error)
    }
  }, [interviews])

  const navigation = [
    { name: 'Overview', icon: '◫' },
    { name: 'Applications', icon: '▤' },
    { name: 'Interviews', icon: '▣' },
    { name: 'Companies', icon: '▦' },
    { name: 'Analytics', icon: '◷' },
    { name: 'Reminders', icon: '♧' },
  ]

  const filteredApplications = applications.filter((app) =>
    `${app.company} ${app.role} ${app.status} ${app.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const pageApplications = filteredApplications
    .filter((app) => statusFilter === 'All' || app.status === statusFilter)
    .sort((a, b) => {
      if (sortBy === 'company') return a.company.localeCompare(b.company)
      if (sortBy === 'status') return a.status.localeCompare(b.status)

      const dateA = dateValue(a.date)
      const dateB = dateValue(b.date)
      return sortBy === 'oldest' ? dateA - dateB : dateB - dateA
    })

  // Follow-up reminders are derived from the dates already saved on applications.
  // Date-only values are parsed locally to avoid timezone shifts.
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const followUpReminders = applications
    .filter((app) => {
      const followUpDate = app.followUpDate ?? ''
      return Boolean(followUpDate) && !['Offer', 'Rejected'].includes(app.status)
    })
    .map((app) => {
      const [year, month, day] = (app.followUpDate ?? '').split('-').map(Number)
      const due = new Date(year, month - 1, day)
      due.setHours(0, 0, 0, 0)
      const daysRemaining = Math.round((due.getTime() - today.getTime()) / 86400000)
      return { ...app, daysRemaining }
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
  const overdueFollowUps = followUpReminders.filter((app) => app.daysRemaining < 0).length
  const dueTodayFollowUps = followUpReminders.filter((app) => app.daysRemaining === 0).length
  const upcomingFollowUps = followUpReminders.filter((app) => app.daysRemaining > 0).length

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported')
      setNotificationsEnabled(false)
      return
    }

    try {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)
      const enabled = permission === 'granted'
      setNotificationsEnabled(enabled)
      localStorage.setItem(NOTIFICATIONS_ENABLED_KEY, String(enabled))
    } catch (error) {
      console.error('Could not enable browser notifications:', error)
      setNotificationsEnabled(false)
    }
  }

  const handleDisableNotifications = () => {
    setNotificationsEnabled(false)
    try {
      localStorage.setItem(NOTIFICATIONS_ENABLED_KEY, 'false')
    } catch (error) {
      console.error('Could not save notification preference:', error)
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported')
      return
    }

    setNotificationPermission(Notification.permission)
    if (Notification.permission !== 'granted') {
      setNotificationsEnabled(false)
      try {
        localStorage.setItem(NOTIFICATIONS_ENABLED_KEY, 'false')
      } catch (error) {
        console.error('Could not save notification preference:', error)
      }
    }
  }, [])

  useEffect(() => {
    if (!notificationsEnabled || notificationPermission !== 'granted') return
    if (typeof window === 'undefined' || !('Notification' in window)) return

    let alreadyNotified: string[] = []
    try {
      const saved = localStorage.getItem(NOTIFIED_REMINDERS_KEY)
      const parsed = saved ? JSON.parse(saved) : []
      if (Array.isArray(parsed)) alreadyNotified = parsed.filter((item): item is string => typeof item === 'string')
    } catch (error) {
      console.error('Could not read notification history:', error)
    }

    const updatedHistory = [...alreadyNotified]
    followUpReminders.forEach((app) => {
      // Upcoming alerts are sent one day before the follow-up date to avoid daily notifications.
      const category = app.daysRemaining < 0 ? 'overdue' : app.daysRemaining === 0 ? 'today' : app.daysRemaining === 1 ? 'tomorrow' : ''
      if (!category) return

      const notificationKey = `${app.id}-${app.followUpDate}-${category}`
      if (updatedHistory.includes(notificationKey)) return

      const title = category === 'overdue'
        ? `Follow-up overdue: ${app.company}`
        : category === 'today'
          ? `Follow-up due today: ${app.company}`
          : `Follow-up tomorrow: ${app.company}`
      const body = `${app.role} · ${formatInterviewDate(app.followUpDate ?? '')}`

      try {
        const notification = new Notification(title, { body, tag: notificationKey })
        notification.onclick = () => {
          window.focus()
          setActivePage('Reminders')
          notification.close()
        }
        updatedHistory.push(notificationKey)
      } catch (error) {
        console.error('Could not show browser notification:', error)
      }
    })

    if (updatedHistory.length !== alreadyNotified.length) {
      try {
        localStorage.setItem(NOTIFIED_REMINDERS_KEY, JSON.stringify(updatedHistory))
      } catch (error) {
        console.error('Could not save notification history:', error)
      }
    }
  }, [followUpReminders, notificationsEnabled, notificationPermission])

  // Recent activity uses the last edit time, then creation time.
  // Older saved records fall back to their recorded application date.
  const recentApplications = filteredApplications
    .map((app) => ({
      ...app,
      activityAt: app.updatedAt ?? app.createdAt ?? dateValue(app.date),
      activityType: app.updatedAt ? 'Updated' : 'Added',
    }))
    .sort((a, b) => b.activityAt - a.activityAt)
    .slice(0, 5)
      const upcomingScheduleItems = [
    ...interviews
      .filter((interview) => {
        const interviewDate = new Date(
          `${interview.date}T${interview.time || '00:00'}`
        )
        return (
          interview.status === 'Scheduled' &&
          interviewDate.getTime() > Date.now()
        )
      })
      .map((interview) => ({
        id: `interview-${interview.id}`,
        kind: 'Interview',
        company: interview.company,
        role: interview.role,
        date: interview.date,
        time: interview.time,
        timestamp: new Date(
          `${interview.date}T${interview.time || '00:00'}`
        ).getTime(),
      })),
    ...followUpReminders
      .filter((app) => app.daysRemaining > 0)
      .map((app) => ({
        id: `followup-${app.id}`,
        kind: 'Follow-up',
        company: app.company,
        role: app.role,
        date: app.followUpDate ?? '',
        time: '',
        timestamp: new Date(`${app.followUpDate}T00:00:00`).getTime(),
      })),
  ]
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(0, 6)

  const totalApplications = applications.length
  const totalInterviews = applications.filter(
    (app) => app.status === 'Interview'
  ).length
  const totalOffers = applications.filter(
    (app) => app.status === 'Offer'
  ).length
  const totalResponses = applications.filter((app) =>
    ['Under Review', 'Interview', 'Offer', 'Rejected'].includes(app.status)
  ).length
  const responseRate =
    totalApplications === 0
      ? 0
      : Math.round((totalResponses / totalApplications) * 100)

  const scheduledInterviews = interviews.filter(
    (interview) => interview.status === 'Scheduled'
  ).length
  const completedInterviews = interviews.filter(
    (interview) => interview.status === 'Completed'
  ).length
  const cancelledInterviews = interviews.filter(
    (interview) => interview.status === 'Cancelled'
  ).length

  const filteredInterviews = interviews
    .filter((interview) =>
      `${interview.company} ${interview.role} ${interview.type} ${interview.location}`
        .toLowerCase()
        .includes(interviewSearch.toLowerCase())
    )
    .filter(
      (interview) =>
        interviewFilter === 'All' || interview.status === interviewFilter
    )
    .sort((a, b) => {
      const dateA = new Date(
        `${a.date}T${a.time || '00:00'}`
      ).getTime()
      const dateB = new Date(
        `${b.date}T${b.time || '00:00'}`
      ).getTime()
      return dateA - dateB
    })

  // Companies are calculated from the existing application and interview
  // records. No separate company records are created or stored.
  const companySummaries = useMemo(() => {
    const grouped = new Map<string, CompanySummary>()

    const getGroup = (companyName: string) => {
      const cleanName = companyName.trim()
      const key = cleanName.toLocaleLowerCase()

      if (!key) return null

      let group = grouped.get(key)

      if (!group) {
        group = {
          name: cleanName,
          applications: [],
          interviews: [],
          offers: 0,
          rejected: 0,
          latestDate: 0,
          roles: [],
          locations: [],
        }
        grouped.set(key, group)
      }

      return group
    }

    applications.forEach((app) => {
      const group = getGroup(app.company)
      if (!group) return

      group.applications.push(app)
      if (app.status === 'Offer') group.offers += 1
      if (app.status === 'Rejected') group.rejected += 1

      group.latestDate = Math.max(
        group.latestDate,
        dateValue(app.date)
      )

      if (app.role.trim() && !group.roles.includes(app.role.trim())) {
        group.roles.push(app.role.trim())
      }

      if (
        app.location.trim() &&
        !group.locations.includes(app.location.trim())
      ) {
        group.locations.push(app.location.trim())
      }
    })

    interviews.forEach((interview) => {
      const group = getGroup(interview.company)
      if (!group) return

      group.interviews.push(interview)

      group.latestDate = Math.max(
        group.latestDate,
        dateValue(interview.date)
      )

      if (
        interview.role.trim() &&
        !group.roles.includes(interview.role.trim())
      ) {
        group.roles.push(interview.role.trim())
      }

      if (
        interview.location.trim() &&
        !group.locations.includes(interview.location.trim())
      ) {
        group.locations.push(interview.location.trim())
      }
    })

    return Array.from(grouped.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  }, [applications, interviews])

  const filteredCompanies = companySummaries.filter((company) => {
    const searchable = [
      company.name,
      ...company.roles,
      ...company.locations,
    ]
      .join(' ')
      .toLowerCase()

    return searchable.includes(companySearch.toLowerCase())
  })

  // Analytics are calculated directly from the saved records above.
  const applicationStatuses = [
    'Applied',
    'Under Review',
    'Interview',
    'Offer',
    'Rejected',
  ]

  const applicationStatusBreakdown = applicationStatuses.map((status) => ({
    status,
    count: applications.filter((app) => app.status === status).length,
  }))

  const rejectedApplications = applications.filter(
    (app) => app.status === 'Rejected'
  ).length
  const offerRate = totalApplications
    ? Math.round((totalOffers / totalApplications) * 100)
    : 0
  const rejectionRate = totalApplications
    ? Math.round((rejectedApplications / totalApplications) * 100)
    : 0

  const maxStatusCount = Math.max(
    1,
    ...applicationStatusBreakdown.map((item) => item.count)
  )

  const interviewStatusBreakdown = [
    { status: 'Scheduled', count: scheduledInterviews },
    { status: 'Completed', count: completedInterviews },
    { status: 'Cancelled', count: cancelledInterviews },
  ]
  const maxInterviewCount = Math.max(
    1,
    ...interviewStatusBreakdown.map((item) => item.count)
  )

  const companyPerformance = [...companySummaries]
    .filter((company) => company.applications.length > 0)
    .sort((a, b) => {
      if (b.applications.length !== a.applications.length) {
        return b.applications.length - a.applications.length
      }
      return a.name.localeCompare(b.name)
    })
    .slice(0, 6)
  const maxCompanyApplications = Math.max(
    1,
    ...companyPerformance.map((company) => company.applications.length)
  )

  const applicationTimeline = (() => {
    const months = new Map<string, { label: string; timestamp: number; count: number }>()

    applications.forEach((app) => {
      const parsed = new Date(app.date)
      if (Number.isNaN(parsed.getTime())) return

      const year = parsed.getFullYear()
      const month = parsed.getMonth()
      const key = `${year}-${String(month + 1).padStart(2, '0')}`
      const existing = months.get(key)

      if (existing) {
        existing.count += 1
      } else {
        months.set(key, {
          label: parsed.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric',
          }),
          timestamp: new Date(year, month, 1).getTime(),
          count: 1,
        })
      }
    })

    return Array.from(months.values())
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-6)
  })()

  const maxTimelineCount = Math.max(
    1,
    ...applicationTimeline.map((item) => item.count)
  )

  const handleAdd = () => {
    setEditingId(null)
    setFormData(emptyForm)
    setShowForm(true)
  }

  const handleEdit = (app: Application) => {
    setEditingId(app.id)
    setFormData({
      company: app.company,
      role: app.role,
      location: app.location,
      salary: app.salary,
      date: getInputDate(app.date),
      status: app.status,
      recruiter: app.recruiter ?? '',
      recruiterEmail: app.recruiterEmail ?? '',
      recruiterPhone: app.recruiterPhone ?? '',
      followUpDate: app.followUpDate ?? '',
      notes: app.notes ?? '',
    })
    setShowForm(true)
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const company = formData.company.trim()
    const role = formData.role.trim()

    if (!company || !role || !formData.date) return

    if (editingId !== null) {
      setApplications((previous) =>
        previous.map((app) =>
          app.id === editingId
            ? {
                ...app,
                company,
                role,
                location: formData.location.trim(),
                salary: formData.salary.trim(),
                date: formatDate(formData.date),
                status: formData.status,
                recruiter: formData.recruiter.trim(),
                recruiterEmail: formData.recruiterEmail.trim(),
                recruiterPhone: formData.recruiterPhone.trim(),
                followUpDate: formData.followUpDate,
                notes: formData.notes.trim(),
                updatedAt: Date.now(),
                initials: company.charAt(0).toUpperCase(),
              }
            : app
        )
      )
      setUpdatedCount((previous) => previous + 1)
    } else {
      const newApplication: Application = {
        id: Date.now(),
        company,
        role,
        location: formData.location.trim(),
        salary: formData.salary.trim(),
        date: formatDate(formData.date),
        status: formData.status,
        recruiter: formData.recruiter.trim(),
        recruiterEmail: formData.recruiterEmail.trim(),
        recruiterPhone: formData.recruiterPhone.trim(),
        followUpDate: formData.followUpDate,
        notes: formData.notes.trim(),
        createdAt: Date.now(),
        initials: company.charAt(0).toUpperCase(),
      }

      setApplications((previous) => [newApplication, ...previous])
    }

    handleCancel()
  }

  const handleDelete = (id: number, company: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the application for ${company}?`
    )

    if (confirmed) {
      setApplications((previous) =>
        previous.filter((app) => app.id !== id)
      )
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData(emptyForm)
  }

  const handleScheduleInterview = () => {
    setEditingInterviewId(null)
    setInterviewFormData(emptyInterviewForm)
    setShowInterviewForm(true)
  }

  const handleEditInterview = (interview: Interview) => {
    setEditingInterviewId(interview.id)
    setInterviewFormData({
      company: interview.company,
      role: interview.role,
      date: interview.date,
      time: interview.time,
      type: interview.type,
      location: interview.location,
      status: interview.status,
      notes: interview.notes,
    })
    setShowInterviewForm(true)
  }

  const handleInterviewSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const company = interviewFormData.company.trim()
    const role = interviewFormData.role.trim()

    if (
      !company ||
      !role ||
      !interviewFormData.date ||
      !interviewFormData.time
    ) {
      return
    }

    if (editingInterviewId !== null) {
      setInterviews((previous) =>
        previous.map((interview) =>
          interview.id === editingInterviewId
            ? {
                ...interviewFormData,
                id: interview.id,
                company,
                role,
                location: interviewFormData.location.trim(),
                notes: interviewFormData.notes.trim(),
              }
            : interview
        )
      )
    } else {
      const newInterview: Interview = {
        id: Date.now(),
        company,
        role,
        date: interviewFormData.date,
        time: interviewFormData.time,
        type: interviewFormData.type,
        location: interviewFormData.location.trim(),
        status: interviewFormData.status,
        notes: interviewFormData.notes.trim(),
      }

      setInterviews((previous) => [...previous, newInterview])
    }

    handleInterviewCancel()
  }

  const handleDeleteInterview = (id: number, company: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the interview with ${company}?`
    )

    if (confirmed) {
      setInterviews((previous) =>
        previous.filter((interview) => interview.id !== id)
      )
    }
  }

  const handleInterviewCancel = () => {
    setShowInterviewForm(false)
    setEditingInterviewId(null)
    setInterviewFormData(emptyInterviewForm)
  }

  const showPrimaryButton =
    activePage === 'Overview' ||
    activePage === 'Applications' ||
    activePage === 'Interviews'

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>CareerPilot <b>AI</b></span>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span>✦ CareerPilot AI</span>
            <p>Your career journey starts here.</p>
          </div>

          <div className="profile">
            <div className="avatar">M</div>
            <div>
              <strong>My Profile</strong>
              <small>Free Plan</small>
            </div>
            <span className="profile-more">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <b>{activePage}</b>
          </div>

          <div className="top-actions">
            <button
              className="icon-button"
              aria-label="Open follow-up reminders"
              title="Open follow-up reminders"
              onClick={() => setActivePage('Reminders')}
            >
              ♧
              {followUpReminders.length > 0 && <span style={{ marginLeft: '5px', fontSize: '10px', color: '#a995ff' }}>{followUpReminders.length}</span>}
            </button>
            <div className="avatar small">M</div>
          </div>
        </header>

        <section className="dashboard">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">
                {activePage === 'Interviews'
                  ? 'PREPARE FOR YOUR NEXT OPPORTUNITY'
                  : activePage === 'Companies'
                    ? 'YOUR EMPLOYER DIRECTORY'
                    : activePage === 'Analytics'
                      ? 'INSIGHTS FROM YOUR JOB SEARCH'
                      : 'YOUR CAREER AT A GLANCE'}
              </p>

              <h1>
                {activePage === 'Overview' ? 'Welcome back!' : activePage}
              </h1>

              <p className="subtitle">
                {activePage === 'Interviews'
                  ? 'Organize your interviews and stay prepared.'
                  : activePage === 'Companies'
                    ? 'See your application history grouped by company.'
                    : activePage === 'Analytics'
                      ? 'Understand your application progress with figures from your records.'
                      : activePage === 'Reminders'
                        ? 'Keep track of overdue, today and upcoming follow-ups.'
                        : 'Track your progress and take the next step in your career.'}
              </p>
            </div>

            {showPrimaryButton && (
              <button
                className="primary-button"
                onClick={
                  activePage === 'Interviews'
                    ? handleScheduleInterview
                    : handleAdd
                }
              >
                {activePage === 'Interviews'
                  ? '+ Schedule Interview'
                  : '+ Add Application'}
              </button>
            )}
          </div>

          {activePage === 'Reminders' ? (
            <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="stats-grid">
                <div className="stat-card"><span className="stat-icon orange">!</span><p>Overdue</p><h2>{overdueFollowUps}</h2><small>Follow-ups past their date</small></div>
                <div className="stat-card"><span className="stat-icon blue">◷</span><p>Due Today</p><h2>{dueTodayFollowUps}</h2><small>Need attention today</small></div>
                <div className="stat-card"><span className="stat-icon green">✓</span><p>Upcoming</p><h2>{upcomingFollowUps}</h2><small>Scheduled for later</small></div>
                <div className="stat-card"><span className="stat-icon purple">▤</span><p>Total Reminders</p><h2>{followUpReminders.length}</h2><small>Active application follow-ups</small></div>
              </div>

              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '12px' }}>
                  <div>
                    <h3>Browser Notifications</h3>
                    <p>Get an alert while CareerPilot AI is open for overdue, due-today and next-day follow-ups.</p>
                  </div>
                  <span className={`status ${notificationsEnabled && notificationPermission === 'granted' ? 'offer' : 'under-review'}`}>
                    {notificationPermission === 'unsupported' ? 'Not supported' : notificationPermission === 'denied' ? 'Blocked' : notificationsEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                {notificationPermission === 'unsupported' ? (
                  <p style={{ color: '#929bb4', fontSize: '11px', lineHeight: 1.6, margin: 0 }}>This browser does not support desktop notifications. You can still use the in-app follow-up schedule below.</p>
                ) : notificationPermission === 'denied' ? (
                  <p style={{ color: '#f1ca83', fontSize: '11px', lineHeight: 1.6, margin: 0 }}>Notifications are blocked by your browser. Open this site's browser permissions, change Notifications to Allow, then refresh CareerPilot AI.</p>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <p style={{ color: '#929bb4', fontSize: '11px', lineHeight: 1.6, margin: 0, flex: '1 1 250px' }}>
                      {notificationsEnabled ? 'Browser alerts are enabled. You can turn them off here.' : 'Allow notifications to receive follow-up alerts. Your browser will ask for permission.'}
                    </p>
                    {notificationsEnabled ? (
                      <button type="button" className="cancel-button" onClick={handleDisableNotifications}>Turn off notifications</button>
                    ) : (
                      <button type="button" className="primary-button" onClick={handleEnableNotifications}>Enable notifications</button>
                    )}
                  </div>
                )}
                <p style={{ color: '#77839e', fontSize: '10px', lineHeight: 1.6, margin: '10px 0 0' }}>Alerts appear once per application and follow-up date: overdue, due today, or one day before. Notifications currently work only while this app is open; background alerts after closing it require a future service-worker/PWA upgrade.</p>
              </div>

              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '18px' }}>
                  <div><h3>Follow-up Schedule</h3><p>Applications with a saved follow-up date, sorted by the nearest date.</p></div>
                  <button className="text-button" onClick={() => setActivePage('Applications')}>Manage applications →</button>
                </div>
                {followUpReminders.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {followUpReminders.map((app) => (
                      <div key={app.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px', padding: '16px', border: '1px solid #292d42', borderRadius: '12px', background: '#151827' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '180px', flex: '1' }}>
                          <div className="company-icon">{app.initials}</div>
                          <div className="company-info"><strong>{app.company}</strong><small>{app.role}</small><small>Follow-up: {formatInterviewDate(app.followUpDate ?? '')}</small></div>
                        </div>
                        <span className={`status ${app.status.toLowerCase().replace(/\s+/g, '-')}`}>{app.status}</span>
                        <div style={{ minWidth: '130px', textAlign: 'right' }}>
                          <strong style={{ color: app.daysRemaining < 0 ? '#f08b91' : app.daysRemaining === 0 ? '#f2bd68' : '#8bd6ae' }}>
                            {app.daysRemaining < 0 ? `${Math.abs(app.daysRemaining)} day${Math.abs(app.daysRemaining) === 1 ? '' : 's'} overdue` : app.daysRemaining === 0 ? 'Due today' : `In ${app.daysRemaining} day${app.daysRemaining === 1 ? '' : 's'}`}
                          </strong>
                        </div>
                        <button type="button" className="text-button" onClick={() => handleEdit(app)}>Edit date</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '32px 12px' }}>
                    <h3>No follow-up reminders yet</h3>
                    <p>Add a follow-up date to an application using its Edit button. It will appear here automatically.</p>
                    <button className="primary-button" onClick={() => setActivePage('Applications')}>Go to Applications</button>
                  </div>
                )}
              </div>
              <p style={{ color: '#858da5', fontSize: '11px', lineHeight: 1.6, margin: 0 }}>Reminders are calculated from the follow-up dates saved in this browser. Applications marked Offer or Rejected are excluded because they no longer need an active follow-up.</p>
            </section>
          ) : activePage === 'Applications' ? (
            <section
              className="applications-page"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '18px' }}>
                  <div>
                    <h3>Manage Applications</h3>
                    <p>
                      Search, filter and organize all your job applications.
                    </p>
                  </div>
                  <strong style={{ color: '#a99aff' }}>
                    {applications.length} total
                  </strong>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '18px',
                  }}
                >
                  {[
                    'All',
                    'Applied',
                    'Under Review',
                    'Interview',
                    'Offer',
                    'Rejected',
                  ].map((status) => {
                    const count =
                      status === 'All'
                        ? applications.length
                        : applications.filter(
                            (app) => app.status === status
                          ).length

                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        style={{
                          border:
                            statusFilter === status
                              ? '1px solid #8b78ff'
                              : '1px solid #343141',
                          background:
                            statusFilter === status
                              ? 'rgba(139, 120, 255, 0.18)'
                              : '#17151f',
                          color:
                            statusFilter === status
                              ? '#c7bcff'
                              : '#b9b5c7',
                          borderRadius: '9px',
                          padding: '9px 13px',
                          cursor: 'pointer',
                          fontSize: '13px',
                        }}
                      >
                        {status} <span style={{ opacity: 0.75 }}>({count})</span>
                      </button>
                    )
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '12px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    className="search-input"
                    style={{ flex: '1 1 240px', minWidth: 0, margin: 0 }}
                    placeholder="Search company, role or location..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <select
                    aria-label="Sort applications"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      background: '#17151f',
                      color: '#eeeaf7',
                      border: '1px solid #343141',
                      borderRadius: '9px',
                      padding: '11px 13px',
                      minWidth: '175px',
                    }}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="company">Company name A–Z</option>
                    <option value="status">Status</option>
                  </select>
                </div>
              </div>

              <div
                className="panel"
                style={{ padding: '22px', overflow: 'hidden' }}
              >
                <div className="panel-heading" style={{ marginBottom: '16px' }}>
                  <div>
                    <h3>All Applications</h3>
                    <p>
                      Showing {pageApplications.length} of{' '}
                      {applications.length} applications
                    </p>
                  </div>
                </div>

                {pageApplications.length > 0 ? (
                  <div style={{ width: '100%', overflowX: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        minWidth: '0',
                        tableLayout: 'fixed',
                        borderCollapse: 'collapse',
                        textAlign: 'left',
                      }}
                    >
                      <colgroup>
                        <col style={{ width: '25%' }} />
                        <col style={{ width: '13%' }} />
                        <col style={{ width: '9%' }} />
                        <col style={{ width: '15%' }} />
                        <col style={{ width: '13%' }} />
                        <col style={{ width: '25%' }} />
                      </colgroup>
                      <thead>
                        <tr
                          style={{
                            color: '#9690a5',
                            fontSize: '11px',
                            borderBottom: '1px solid #343141',
                          }}
                        >
                          {[
                            'Company / Role',
                            'Location',
                            'Salary',
                            'Applied Date',
                            'Status',
                            'Actions',
                          ].map((heading) => (
                            <th
                              key={heading}
                              style={{
                                padding: '13px 7px',
                                fontWeight: 600,
                                fontSize: '10px',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {pageApplications.map((app) => (
                          <tr
                            key={app.id}
                            style={{
                              borderBottom: '1px solid #292633',
                              color: '#eeeaf7',
                            }}
                          >
                            <td
                              style={{
                                padding: '15px 7px',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  minWidth: 0,
                                }}
                              >
                                <div className="company-icon">{app.initials}</div>
                                <div
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '4px',
                                    minWidth: 0,
                                    overflowWrap: 'anywhere',
                                  }}
                                >
                                  <strong>{app.company}</strong>
                                  <small style={{ color: '#9690a5' }}>
                                    {app.role}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td
                              style={{
                                padding: '15px 7px',
                                color: '#b9b5c7',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {app.location || '—'}
                            </td>
                            <td
                              style={{
                                padding: '15px 7px',
                                color: '#b9b5c7',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {app.salary || '—'}
                            </td>
                            <td
                              style={{
                                padding: '15px 7px',
                                color: '#b9b5c7',
                                fontSize: '10px',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {app.date}
                            </td>
                            <td style={{ padding: '15px 7px' }}>
                              <span
                                className={`status ${app.status
                                  .toLowerCase()
                                  .replace(/\s+/g, '-')}`}
                              >
                                {app.status}
                              </span>
                            </td>
                            <td style={{ padding: '15px 7px', whiteSpace: 'nowrap' }}>
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'nowrap',
                                  alignItems: 'center',
                                  gap: '5px',
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedApplication(app)}
                                  aria-label={`View ${app.company} application details`}
                                  style={{
                                    background: '#29233f',
                                    border: '1px solid #65549a',
                                    color: '#d2c7ff',
                                    padding: '7px 8px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '10px',
                                    flexShrink: 0,
                                  }}
                                >
                                  Details
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(app)}
                                  aria-label={`Edit ${app.company} application`}
                                  style={{
                                    background: '#252d43',
                                    border: '1px solid #414c68',
                                    color: '#eef0ff',
                                    padding: '7px 8px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '10px',
                                    flexShrink: 0,
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(app.id, app.company)}
                                  aria-label={`Delete ${app.company} application`}
                                  style={{
                                    background: '#35232e',
                                    border: '1px solid #9c5365',
                                    color: '#ff9caa',
                                    padding: '7px 8px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '10px',
                                    flexShrink: 0,
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div
                    className="empty-state"
                    style={{ padding: '35px 12px', textAlign: 'center' }}
                  >
                    No applications match your search or selected filter.
                  </div>
                )}
              </div>
            </section>
          ) : activePage === 'Interviews' ? (
            <section
              className="interviews-page"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">▣</span>
                  <p>Total Interviews</p>
                  <h2>{interviews.length}</h2>
                  <small>All scheduled interviews</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon blue">◷</span>
                  <p>Scheduled</p>
                  <h2>{scheduledInterviews}</h2>
                  <small>Upcoming or planned</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon green">✓</span>
                  <p>Completed</p>
                  <h2>{completedInterviews}</h2>
                  <small>Interviews completed</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon orange">×</span>
                  <p>Cancelled</p>
                  <h2>{cancelledInterviews}</h2>
                  <small>Cancelled interviews</small>
                </div>
              </div>

              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '18px' }}>
                  <div>
                    <h3>Manage Interviews</h3>
                    <p>
                      Keep track of your interview schedule and progress.
                    </p>
                  </div>
                  <strong style={{ color: '#a99aff' }}>
                    {interviews.length} total
                  </strong>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '18px',
                  }}
                >
                  {['All', 'Scheduled', 'Completed', 'Cancelled'].map(
                    (status) => {
                      const count =
                        status === 'All'
                          ? interviews.length
                          : interviews.filter(
                              (interview) => interview.status === status
                            ).length

                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setInterviewFilter(status)}
                          style={{
                            border:
                              interviewFilter === status
                                ? '1px solid #8b78ff'
                                : '1px solid #343141',
                            background:
                              interviewFilter === status
                                ? 'rgba(139, 120, 255, 0.18)'
                                : '#17151f',
                            color:
                              interviewFilter === status
                                ? '#c7bcff'
                                : '#b9b5c7',
                            borderRadius: '9px',
                            padding: '9px 13px',
                            cursor: 'pointer',
                            fontSize: '13px',
                          }}
                        >
                          {status} ({count})
                        </button>
                      )
                    }
                  )}
                </div>

                <input
                  className="search-input"
                  style={{ width: '100%', maxWidth: '100%', margin: 0 }}
                  placeholder="Search company, role or interview type..."
                  value={interviewSearch}
                  onChange={(e) => setInterviewSearch(e.target.value)}
                />
              </div>

              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '18px' }}>
                  <div>
                    <h3>Interview Schedule</h3>
                    <p>
                      Showing {filteredInterviews.length} of{' '}
                      {interviews.length} interviews
                    </p>
                  </div>
                </div>

                {filteredInterviews.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    {filteredInterviews.map((interview) => (
                      <div
                        key={interview.id}
                        style={{
                          background: '#171b2b',
                          border: '1px solid #2b3349',
                          borderRadius: '12px',
                          padding: '18px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '13px',
                            flex: '1 1 220px',
                            minWidth: 0,
                          }}
                        >
                          <div className="company-icon">
                            {interview.company.charAt(0).toUpperCase()}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '5px',
                              minWidth: 0,
                            }}
                          >
                            <strong style={{ color: '#eef0ff' }}>
                              {interview.company}
                            </strong>
                            <span style={{ color: '#aab2c9', fontSize: '13px' }}>
                              {interview.role}
                            </span>
                            <span style={{ color: '#929bb4', fontSize: '12px' }}>
                              {interview.type} interview
                            </span>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                            flex: '1 1 150px',
                          }}
                        >
                          <strong style={{ color: '#d9d5ec', fontSize: '13px' }}>
                            {formatInterviewDate(interview.date)}
                          </strong>
                          <span style={{ color: '#aab2c9', fontSize: '13px' }}>
                            {interview.time}
                          </span>
                          {interview.location && (
                            <span
                              style={{
                                color: '#929bb4',
                                fontSize: '12px',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {interview.location}
                            </span>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            alignItems: 'flex-start',
                          }}
                        >
                          <span
                            style={{
                              borderRadius: '20px',
                              padding: '6px 11px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background:
                                interview.status === 'Completed'
                                  ? 'rgba(57, 181, 125, 0.15)'
                                  : interview.status === 'Cancelled'
                                    ? 'rgba(220, 100, 120, 0.15)'
                                    : 'rgba(105, 170, 255, 0.15)',
                              color:
                                interview.status === 'Completed'
                                  ? '#70d9a8'
                                  : interview.status === 'Cancelled'
                                    ? '#ff9caa'
                                    : '#83baff',
                            }}
                          >
                            {interview.status}
                          </span>
                          <div style={{ display: 'flex', gap: '7px' }}>
                            <button
                              type="button"
                              onClick={() => handleEditInterview(interview)}
                              style={{
                                background: '#252d43',
                                border: '1px solid #414c68',
                                color: '#eef0ff',
                                padding: '7px 10px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '11px',
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteInterview(
                                  interview.id,
                                  interview.company
                                )
                              }
                              style={{
                                background: '#35232e',
                                border: '1px solid #9c5365',
                                color: '#ff9caa',
                                padding: '7px 10px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '11px',
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {interview.notes && (
                          <div
                            style={{
                              flex: '1 1 100%',
                              borderTop: '1px solid #2b3349',
                              paddingTop: '12px',
                              color: '#aab2c9',
                              fontSize: '12px',
                              lineHeight: 1.6,
                            }}
                          >
                            <strong style={{ color: '#d9d5ec' }}>
                              Notes:{' '}
                            </strong>
                            {interview.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="empty-state"
                    style={{ padding: '40px 15px', textAlign: 'center' }}
                  >
                    <h3 style={{ marginBottom: '8px' }}>No interviews found</h3>
                    <p style={{ color: '#929bb4' }}>
                      {interviews.length === 0
                        ? 'You have not scheduled any interviews yet. Click Schedule Interview to add your first one.'
                        : 'Try changing your search or selected filter.'}
                    </p>
                    {interviews.length === 0 && (
                      <button
                        className="primary-button"
                        style={{ marginTop: '15px' }}
                        onClick={handleScheduleInterview}
                      >
                        + Schedule Your First Interview
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          ) : activePage === 'Companies' ? (
            <section
              className="companies-page"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">▦</span>
                  <p>Total Companies</p>
                  <h2>{companySummaries.length}</h2>
                  <small>Companies in your records</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon blue">▤</span>
                  <p>Applications</p>
                  <h2>{totalApplications}</h2>
                  <small>Across all companies</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon green">✓</span>
                  <p>Offers</p>
                  <h2>{totalOffers}</h2>
                  <small>Offers received</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon orange">◷</span>
                  <p>Interviews</p>
                  <h2>{interviews.length}</h2>
                  <small>Interview records</small>
                </div>
              </div>

              <div className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '18px' }}>
                  <div>
                    <h3>Your Companies</h3>
                    <p>
                      Company details are automatically collected from your
                      application and interview records.
                    </p>
                  </div>
                  <strong style={{ color: '#a99aff' }}>
                    {companySummaries.length} companies
                  </strong>
                </div>

                <input
                  className="search-input"
                  style={{ width: '100%', maxWidth: '100%', margin: 0 }}
                  placeholder="Search companies, job roles or locations..."
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                />
              </div>

              {filteredCompanies.length > 0 ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {filteredCompanies.map((company) => {
                    const applicationCount = company.applications.length
                    const interviewCount = company.interviews.length
                    const latestApplication = [...company.applications].sort(
                      (a, b) => dateValue(b.date) - dateValue(a.date)
                    )[0]

                    return (
                      <article
                        key={company.name.toLowerCase()}
                        className="panel"
                        style={{
                          padding: '20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '16px',
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <div className="company-icon">
                            {company.name.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <h3 style={{ margin: 0, overflowWrap: 'anywhere' }}>
                              {company.name}
                            </h3>
                            <small style={{ color: '#929bb4' }}>
                              {applicationCount + interviewCount} total records
                            </small>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '10px',
                          }}
                        >
                          <div
                            style={{
                              background: '#171b2b',
                              borderRadius: '9px',
                              padding: '12px',
                            }}
                          >
                            <small style={{ color: '#929bb4' }}>
                              Applications
                            </small>
                            <h2 style={{ margin: '5px 0 0' }}>
                              {applicationCount}
                            </h2>
                          </div>
                          <div
                            style={{
                              background: '#171b2b',
                              borderRadius: '9px',
                              padding: '12px',
                            }}
                          >
                            <small style={{ color: '#929bb4' }}>
                              Interviews
                            </small>
                            <h2 style={{ margin: '5px 0 0' }}>
                              {interviewCount}
                            </h2>
                          </div>
                          <div
                            style={{
                              background: '#171b2b',
                              borderRadius: '9px',
                              padding: '12px',
                            }}
                          >
                            <small style={{ color: '#70d9a8' }}>Offers</small>
                            <h2 style={{ margin: '5px 0 0' }}>
                              {company.offers}
                            </h2>
                          </div>
                          <div
                            style={{
                              background: '#171b2b',
                              borderRadius: '9px',
                              padding: '12px',
                            }}
                          >
                            <small style={{ color: '#ff9caa' }}>Rejected</small>
                            <h2 style={{ margin: '5px 0 0' }}>
                              {company.rejected}
                            </h2>
                          </div>
                        </div>

                        <div
                          style={{
                            borderTop: '1px solid #2b3349',
                            paddingTop: '13px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '9px',
                          }}
                        >
                          <div>
                            <small style={{ color: '#929bb4' }}>Job roles</small>
                            <p
                              style={{
                                color: '#d9d5ec',
                                fontSize: '13px',
                                margin: '4px 0 0',
                                lineHeight: 1.5,
                              }}
                            >
                              {company.roles.length
                                ? company.roles.join(', ')
                                : 'No job roles recorded'}
                            </p>
                          </div>

                          <div>
                            <small style={{ color: '#929bb4' }}>Locations</small>
                            <p
                              style={{
                                color: '#d9d5ec',
                                fontSize: '13px',
                                margin: '4px 0 0',
                              }}
                            >
                              {company.locations.length
                                ? company.locations.join(', ')
                                : 'No location recorded'}
                            </p>
                          </div>

                          {latestApplication && (
                            <div>
                              <small style={{ color: '#929bb4' }}>
                                Latest application
                              </small>
                              <p
                                style={{
                                  color: '#d9d5ec',
                                  fontSize: '13px',
                                  margin: '4px 0 0',
                                }}
                              >
                                {latestApplication.date}
                              </p>
                              <span
                                className={`status ${latestApplication.status
                                  .toLowerCase()
                                  .replace(/\s+/g, '-')}`}
                              >
                                {latestApplication.status}
                              </span>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div
                  className="panel empty-state"
                  style={{ padding: '45px 20px', textAlign: 'center' }}
                >
                  <h3 style={{ marginBottom: '8px' }}>
                    {companySummaries.length === 0
                      ? 'No company records yet'
                      : 'No matching companies'}
                  </h3>
                  <p style={{ color: '#929bb4' }}>
                    {companySummaries.length === 0
                      ? 'Add an application or schedule an interview. The company will appear here automatically.'
                      : 'Try another company name, job role or location.'}
                  </p>
                  {companySummaries.length === 0 && (
                    <button
                      className="primary-button"
                      style={{ marginTop: '15px' }}
                      onClick={handleAdd}
                    >
                      + Add Your First Application
                    </button>
                  )}
                </div>
              )}
            </section>
          ) : activePage === 'Analytics' ? (
            <section
              className="analytics-page"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">▤</span>
                  <p>Total Applications</p>
                  <h2>{totalApplications}</h2>
                  <small>All saved application records</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon green">✓</span>
                  <p>Offers</p>
                  <h2>{totalOffers}</h2>
                  <small>{offerRate}% of all applications</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon blue">◷</span>
                  <p>Interviews</p>
                  <h2>{interviews.length}</h2>
                  <small>Saved interview records</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon orange">↗</span>
                  <p>Response Rate</p>
                  <h2>{responseRate}%</h2>
                  <small>Applications beyond Applied</small>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '18px',
                  alignItems: 'stretch',
                }}
              >
                <section className="panel" style={{ padding: '22px', minWidth: 0 }}>
                  <div className="panel-heading" style={{ marginBottom: '20px' }}>
                    <div>
                      <h3>Application Status</h3>
                      <p>How your applications are currently progressing.</p>
                    </div>
                  </div>

                  {totalApplications > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '17px' }}>
                      {applicationStatusBreakdown.map((item) => (
                        <div key={item.status}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '12px',
                              marginBottom: '7px',
                              color: '#d9d5ec',
                              fontSize: '13px',
                            }}
                          >
                            <span>{item.status}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div
                            style={{
                              height: '9px',
                              borderRadius: '20px',
                              background: '#252a3b',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${(item.count / maxStatusCount) * 100}%`,
                                height: '100%',
                                borderRadius: '20px',
                                background: '#9275ff',
                                transition: 'width 0.25s ease',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-state" style={{ padding: '25px 8px', textAlign: 'center' }}>
                      Add an application to see your status breakdown.
                    </p>
                  )}
                </section>

                <section className="panel" style={{ padding: '22px', minWidth: 0 }}>
                  <div className="panel-heading" style={{ marginBottom: '20px' }}>
                    <div>
                      <h3>Interview Insights</h3>
                      <p>Overview of your saved interview schedule.</p>
                    </div>
                  </div>

                  {interviews.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '19px' }}>
                      {interviewStatusBreakdown.map((item) => (
                        <div key={item.status}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '12px',
                              marginBottom: '7px',
                              color: '#d9d5ec',
                              fontSize: '13px',
                            }}
                          >
                            <span>{item.status}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div
                            style={{
                              height: '9px',
                              borderRadius: '20px',
                              background: '#252a3b',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${(item.count / maxInterviewCount) * 100}%`,
                                height: '100%',
                                borderRadius: '20px',
                                background: item.status === 'Completed'
                                  ? '#39b57d'
                                  : item.status === 'Cancelled'
                                    ? '#d46d82'
                                    : '#69aaff',
                                transition: 'width 0.25s ease',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-state" style={{ padding: '25px 8px', textAlign: 'center' }}>
                      Schedule an interview to see your interview insights.
                    </p>
                  )}
                </section>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '18px',
                }}
              >
                <section className="panel" style={{ padding: '22px' }}>
                  <div className="panel-heading" style={{ marginBottom: '14px' }}>
                    <div>
                      <h3>Offer Rate</h3>
                      <p>Offers divided by all applications.</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <strong style={{ fontSize: '34px', color: '#70d9a8' }}>{offerRate}%</strong>
                    <span style={{ color: '#929bb4', fontSize: '12px' }}>({totalOffers} offers)</span>
                  </div>
                  <div style={{ marginTop: '13px', height: '9px', borderRadius: '20px', background: '#252a3b', overflow: 'hidden' }}>
                    <div style={{ width: `${offerRate}%`, height: '100%', background: '#39b57d', borderRadius: '20px' }} />
                  </div>
                </section>

                <section className="panel" style={{ padding: '22px' }}>
                  <div className="panel-heading" style={{ marginBottom: '14px' }}>
                    <div>
                      <h3>Rejection Rate</h3>
                      <p>Rejected applications divided by all applications.</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <strong style={{ fontSize: '34px', color: '#ff9caa' }}>{rejectionRate}%</strong>
                    <span style={{ color: '#929bb4', fontSize: '12px' }}>({rejectedApplications} rejected)</span>
                  </div>
                  <div style={{ marginTop: '13px', height: '9px', borderRadius: '20px', background: '#252a3b', overflow: 'hidden' }}>
                    <div style={{ width: `${rejectionRate}%`, height: '100%', background: '#d46d82', borderRadius: '20px' }} />
                  </div>
                </section>
              </div>

              <section className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '20px' }}>
                  <div>
                    <h3>Company Performance</h3>
                    <p>Companies ranked by the number of applications you recorded.</p>
                  </div>
                </div>

                {companyPerformance.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '17px' }}>
                    {companyPerformance.map((company) => (
                      <div key={company.name.toLowerCase()}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            marginBottom: '7px',
                            color: '#d9d5ec',
                            fontSize: '13px',
                          }}
                        >
                          <strong style={{ overflowWrap: 'anywhere' }}>{company.name}</strong>
                          <span style={{ color: '#a99aff', whiteSpace: 'nowrap' }}>
                            {company.applications.length} applications · {company.offers} offers
                          </span>
                        </div>
                        <div style={{ height: '10px', borderRadius: '20px', background: '#252a3b', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${(company.applications.length / maxCompanyApplications) * 100}%`,
                              height: '100%',
                              borderRadius: '20px',
                              background: '#9275ff',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-state" style={{ padding: '25px 8px', textAlign: 'center' }}>
                    Company performance will appear after you add applications.
                  </p>
                )}
              </section>

              <section className="panel" style={{ padding: '22px' }}>
                <div className="panel-heading" style={{ marginBottom: '20px' }}>
                  <div>
                    <h3>Application Timeline</h3>
                    <p>Applications grouped by the month in their recorded application date.</p>
                  </div>
                </div>

                {applicationTimeline.length > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))',
                      gap: '14px',
                      alignItems: 'end',
                      minHeight: '175px',
                    }}
                  >
                    {applicationTimeline.map((item) => (
                      <div
                        key={item.timestamp}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: '8px',
                          minWidth: 0,
                          height: '160px',
                        }}
                      >
                        <strong style={{ color: '#d9d5ec', fontSize: '13px' }}>{item.count}</strong>
                        <div
                          style={{
                            width: 'min(100%, 42px)',
                            height: `${Math.max(8, (item.count / maxTimelineCount) * 105)}px`,
                            minHeight: '8px',
                            borderRadius: '8px 8px 3px 3px',
                            background: '#9275ff',
                          }}
                        />
                        <small style={{ color: '#929bb4', textAlign: 'center', fontSize: '11px' }}>
                          {item.label}
                        </small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-state" style={{ padding: '25px 8px', textAlign: 'center' }}>
                    Your application timeline will appear when dated applications are available.
                  </p>
                )}
              </section>

              <p style={{ color: '#858da5', fontSize: '11px', lineHeight: 1.6, margin: 0 }}>
                Analytics are calculated from the application and interview records saved in this browser. Offer and rejection rates use total applications as their denominator. The timeline uses the dates recorded on each application; it does not represent daily activity history.
              </p>
            </section>
          ) : activePage === 'Overview' ? (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">▤</span>
                  <p>Total Applications</p>
                  <h2>{totalApplications}</h2>
                  <small>Across all companies</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon blue">◷</span>
                  <p>Interviews</p>
                  <h2>{String(totalInterviews).padStart(2, '0')}</h2>
                  <small>Keep preparing!</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon green">✓</span>
                  <p>Offers Received</p>
                  <h2>{String(totalOffers).padStart(2, '0')}</h2>
                  <small>Great progress</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon orange">↗</span>
                  <p>Response Rate</p>
                  <h2>{responseRate}%</h2>
                  <small>Application responses</small>
                </div>
                <div className="stat-card">
                  <span className="stat-icon purple">✎</span>
                  <p>Applications Updated</p>
                  <h2>{updatedCount}</h2>
                  <small>Total edits made</small>
                </div>
              </div>

              <div className="content-grid">
                <section className="panel applications-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent Activity</h3>
                      <p>Your five most recently added or updated applications</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setActivePage('Applications')}
                    >
                      View all →
                    </button>
                  </div>

                  <input
                    className="search-input"
                    placeholder="Search companies or roles..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <div className="application-list">
                    {recentApplications.map((app) => (
                      <div className="application-row" key={app.id}>
                        <div className="company-icon">{app.initials}</div>
                        <div className="company-info">
                          <strong>{app.company}</strong>
                          <small>{app.role}</small>
                          <small style={{ color: '#a995ff' }}>
                            {app.activityType === 'Updated' ? 'Updated' : 'Added'} · {new Date(app.activityAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: '2-digit',
                              year: 'numeric',
                            })}
                          </small>
                        </div>
                        <span
                          className={`status ${app.status
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {app.status}
                        </span>
                        <span className="application-date">{app.date}</span>
                        <div
                          className="application-actions"
                          style={{
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleEdit(app)}
                            aria-label={`Edit ${app.company} application`}
                            style={{
                              background: 'transparent',
                              border: '1px solid #777',
                              color: 'inherit',
                              padding: '6px 10px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(app.id, app.company)}
                            aria-label={`Delete ${app.company} application`}
                            style={{
                              background: 'transparent',
                              border: '1px solid #b85b68',
                              color: '#e58b96',
                              padding: '6px 10px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}

                    {recentApplications.length === 0 && (
                      <p className="empty-state">
                        No matching applications found.
                      </p>
                    )}
                  </div>
                </section>

                <section className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Career Activity</h3>
                      <p>Your application overview</p>
                    </div>
                  </div>

                  <div className="activity-chart">
                    <div className="chart-number">{totalApplications}</div>
                    <div className="chart-caption">Applications tracked</div>
                    <div className="chart-bars">
                      {applicationTimeline.length > 0 ? (
                        applicationTimeline.map((item) => (
                          <div className="bar-column" key={item.timestamp}>
                            <div
                              className="bar"
                              title={`${item.count} application(s)`}
                              style={{
                                height: `${Math.max(
                                  8,
                                  (item.count / maxTimelineCount) * 100
                                )}%`,
                              }}
                            />
                            <small>{item.label}</small>
                          </div>
                        ))
                      ) : (
                        <p className="empty-state">No application activity yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="activity-note">
                    <span>✦</span>
                    <p>
                      Stay consistent. Every application is a step forward.
                    </p>
                  </div>
                </section>
              </div>

              <section className="panel" style={{ marginTop: '24px' }}>
                <div className="panel-heading">
                  <div>
                    <h3>Upcoming Schedule</h3>

                    <p>Your next interviews and follow-up reminders</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setActivePage('Reminders')}
                  >
                    View reminders →
                  </button>
                </div>

                <div className="application-list">
                  {upcomingScheduleItems.map((item) => (
                    <div
                      key={item.id}
                      className="application-row"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '16px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div className="company-info">
                        <strong>{item.company}</strong>
                        <small>{item.role}</small>
                        <small>
                          {item.kind} · {new Date(
                            `${item.date}T00:00:00`
                          ).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                          {item.time ? ` · ${item.time}` : ''}
                        </small>
                      </div>

                      <button
                        className="text-button"
                        onClick={() =>
                          setActivePage(
                            item.kind === 'Interview'
                              ? 'Interviews'
                              : 'Reminders'
                          )
                        }
                      >
                        View {item.kind} →
                      </button>
                    </div>
                  ))}

                  {upcomingScheduleItems.length === 0 && (
                    <p className="empty-state">
                      No upcoming interviews or follow-ups. Your schedule is clear!
                    </p>
                  )}
                </div>
              </section>

              <footer className="footer">
                CareerPilot AI <span>•</span> Your career, organized.
              </footer>
            </>
          ) : (
            <section className="panel" style={{ padding: '28px' }}>
              <h3>{activePage}</h3>
              <p>
                This section is planned for a future CareerPilot AI update.
              </p>
            </section>
          )}
        </section>
      </main>

      {showForm && (
        <div className="modal-overlay">
          <div
            className="application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-modal-title"
          >
            <div className="panel-heading">
              <div>
                <h3 id="application-modal-title">
                  {editingId !== null
                    ? 'Edit Application'
                    : 'Add New Application'}
                </h3>
                <p>
                  {editingId !== null
                    ? 'Update your job application details.'
                    : 'Enter your job application details.'}
                </p>
              </div>
              <button
                className="close-button"
                type="button"
                aria-label="Close form"
                onClick={handleCancel}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="company">Company Name *</label>
              <input
                id="company"
                type="text"
                required
                placeholder="e.g. Google"
                value={formData.company}
                onChange={(e) =>
                  setFormData({ ...formData, company: e.target.value })
                }
              />

              <label htmlFor="role">Job Title *</label>
              <input
                id="role"
                type="text"
                required
                placeholder="e.g. Software Developer"
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
              />

              <label htmlFor="location">Location</label>
              <input
                id="location"
                type="text"
                placeholder="e.g. Bengaluru"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
              />

              <label htmlFor="salary">Expected Salary</label>
              <input
                id="salary"
                type="text"
                placeholder="e.g. ₹5 LPA"
                value={formData.salary}
                onChange={(e) =>
                  setFormData({ ...formData, salary: e.target.value })
                }
              />

              <label htmlFor="date">Application Date *</label>
              <input
                id="date"
                type="date"
                required
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
              />

              <label htmlFor="status">Application Status</label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
              >
                <option value="Applied">Applied</option>
                <option value="Under Review">Under Review</option>
                <option value="Interview">Interview</option>
                <option value="Offer">Offer</option>
                <option value="Rejected">Rejected</option>
              </select>

              <div style={{ margin: '18px 0 8px', borderTop: '1px solid #343141', paddingTop: '16px' }}>
                <h4 style={{ margin: '0 0 5px', color: '#d8d1ee' }}>Recruiter & Follow-up Details</h4>
                <p style={{ margin: 0, color: '#9690a5', fontSize: '12px' }}>These fields are optional and saved with this application.</p>
              </div>

              <label htmlFor="recruiter">Recruiter Name</label>
              <input
                id="recruiter"
                type="text"
                placeholder="e.g. Priya Sharma"
                value={formData.recruiter}
                onChange={(e) => setFormData({ ...formData, recruiter: e.target.value })}
              />

              <label htmlFor="recruiterEmail">Recruiter Email</label>
              <input
                id="recruiterEmail"
                type="email"
                placeholder="e.g. recruiter@company.com"
                value={formData.recruiterEmail}
                onChange={(e) => setFormData({ ...formData, recruiterEmail: e.target.value })}
              />

              <label htmlFor="recruiterPhone">Recruiter Phone</label>
              <input
                id="recruiterPhone"
                type="tel"
                placeholder="Phone number (optional)"
                value={formData.recruiterPhone}
                onChange={(e) => setFormData({ ...formData, recruiterPhone: e.target.value })}
              />

              <label htmlFor="followUpDate">Follow-up Date</label>
              <input
                id="followUpDate"
                type="date"
                value={formData.followUpDate}
                onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
              />

              <label htmlFor="applicationNotes">Notes</label>
              <textarea
                id="applicationNotes"
                rows={4}
                placeholder="Add interview preparation notes, recruiter updates, or next steps..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  {editingId !== null
                    ? 'Update Application'
                    : 'Save Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedApplication && (
        <div className="modal-overlay" onClick={() => setSelectedApplication(null)}>
          <div
            className="application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-heading">
              <div>
                <h3 id="application-details-title">Application Details</h3>
                <p>Complete information saved for this job application.</p>
              </div>
              <button
                className="close-button"
                type="button"
                aria-label="Close application details"
                onClick={() => setSelectedApplication(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginTop: '18px' }}>
              {[
                ['Company', selectedApplication.company],
                ['Job Title', selectedApplication.role],
                ['Location', selectedApplication.location || '—'],
                ['Expected Salary', selectedApplication.salary || '—'],
                ['Application Date', selectedApplication.date],
                ['Status', selectedApplication.status],
                ['Recruiter', selectedApplication.recruiter || '—'],
                ['Recruiter Email', selectedApplication.recruiterEmail || '—'],
                ['Recruiter Phone', selectedApplication.recruiterPhone || '—'],
                ['Follow-up Date', selectedApplication.followUpDate ? formatInterviewDate(selectedApplication.followUpDate) : '—'],
              ].map(([label, value]) => (
                <div key={label} style={{ background: '#111522', border: '1px solid #30364a', borderRadius: '9px', padding: '12px', minWidth: 0 }}>
                  <small style={{ display: 'block', color: '#9690a5', marginBottom: '6px' }}>{label}</small>
                  <strong style={{ color: '#eeeaf7', overflowWrap: 'anywhere', fontSize: '13px' }}>{value}</strong>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '16px', background: '#111522', border: '1px solid #30364a', borderRadius: '9px', padding: '14px' }}>
              <strong style={{ color: '#d8d1ee', fontSize: '13px' }}>Notes</strong>
              <p style={{ color: '#b9b5c7', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginBottom: 0, fontSize: '13px' }}>
                {selectedApplication.notes?.trim() || 'No notes added yet.'}
              </p>
            </div>

            <div className="modal-actions">
              <button type="button" className="cancel-button" onClick={() => setSelectedApplication(null)}>Close</button>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  const application = selectedApplication
                  setSelectedApplication(null)
                  handleEdit(application)
                }}
              >
                Edit Details
              </button>
            </div>
          </div>
        </div>
      )}

      {showInterviewForm && (
        <div className="modal-overlay">
          <div
            className="application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="interview-modal-title"
          >
            <div className="panel-heading">
              <div>
                <h3 id="interview-modal-title">
                  {editingInterviewId !== null
                    ? 'Edit Interview'
                    : 'Schedule Interview'}
                </h3>
                <p>
                  {editingInterviewId !== null
                    ? 'Update your interview details.'
                    : 'Add the details of your upcoming interview.'}
                </p>
              </div>
              <button
                className="close-button"
                type="button"
                aria-label="Close interview form"
                onClick={handleInterviewCancel}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInterviewSubmit}>
              <label htmlFor="interview-company">Company Name *</label>
              <input
                id="interview-company"
                type="text"
                required
                placeholder="e.g. Google"
                value={interviewFormData.company}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    company: e.target.value,
                  })
                }
              />

              <label htmlFor="interview-role">Job Title *</label>
              <input
                id="interview-role"
                type="text"
                required
                placeholder="e.g. Software Developer"
                value={interviewFormData.role}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    role: e.target.value,
                  })
                }
              />

              <label htmlFor="interview-date">Interview Date *</label>
              <input
                id="interview-date"
                type="date"
                required
                value={interviewFormData.date}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    date: e.target.value,
                  })
                }
              />

              <label htmlFor="interview-time">Interview Time *</label>
              <input
                id="interview-time"
                type="time"
                required
                value={interviewFormData.time}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    time: e.target.value,
                  })
                }
              />

              <label htmlFor="interview-type">Interview Type</label>
              <select
                id="interview-type"
                value={interviewFormData.type}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    type: e.target.value,
                  })
                }
              >
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Phone">Phone</option>
              </select>

              <label htmlFor="interview-location">Meeting Link / Location</label>
              <input
                id="interview-location"
                type="text"
                placeholder="Meeting link or office address"
                value={interviewFormData.location}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    location: e.target.value,
                  })
                }
              />

              <label htmlFor="interview-status">Interview Status</label>
              <select
                id="interview-status"
                value={interviewFormData.status}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    status: e.target.value,
                  })
                }
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <label htmlFor="interview-notes">Notes (Optional)</label>
              <textarea
                id="interview-notes"
                rows={3}
                placeholder="Add preparation notes or other details..."
                value={interviewFormData.notes}
                onChange={(e) =>
                  setInterviewFormData({
                    ...interviewFormData,
                    notes: e.target.value,
                  })
                }
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleInterviewCancel}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  {editingInterviewId !== null
                    ? 'Update Interview'
                    : 'Save Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App