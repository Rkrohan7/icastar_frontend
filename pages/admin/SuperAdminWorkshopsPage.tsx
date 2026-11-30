import React, { FormEvent, useCallback, useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { toast } from 'react-toastify'
import { dateLocale, useTranslation } from '@/i18n'
import {
  Workshop,
  WorkshopInput,
  WorkshopMode,
  WorkshopRegistration,
  WorkshopStatus,
  workshopService,
} from '@/services/workshopService'

const inputClass = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#E36A3A] focus:outline-none focus:ring-2 focus:ring-[#E36A3A]'
const dateInputValue = (value?: string) => value ? new Date(value).toISOString().slice(0, 16) : ''

const emptyDraft = (): WorkshopInput => ({
  title: '',
  description: '',
  learningOutcomes: [],
  durationDays: 1,
  mode: 'ONLINE',
  startAt: '',
  endAt: '',
  registrationDeadline: '',
  venue: '',
  city: '',
  onlinePlatform: '',
  instructorName: '',
  language: '',
  targetAudience: '',
  prerequisites: '',
  feeAmount: 1499,
  capacity: undefined,
  coverImageUrl: '',
  status: 'DRAFT',
  showOnLanding: false,
})

const toDraft = (workshop: Workshop): WorkshopInput => ({
  ...workshop,
  startAt: dateInputValue(workshop.startAt),
  endAt: dateInputValue(workshop.endAt),
  registrationDeadline: dateInputValue(workshop.registrationDeadline),
})

const formatDate = (value: string) =>
  new Date(value).toLocaleString(dateLocale('en-IN'), { dateStyle: 'medium', timeStyle: 'short' })

const WorkshopEditor: React.FC<{
  workshop: Workshop | null
  onClose: () => void
  onSaved: (workshop: Workshop) => void
}> = ({ workshop, onClose, onSaved }) => {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<WorkshopInput>(() => workshop ? toDraft(workshop) : emptyDraft())
  const [outcomesText, setOutcomesText] = useState((workshop?.learningOutcomes ?? []).join('\n'))
  const [saving, setSaving] = useState(false)

  const setField = <K extends keyof WorkshopInput>(key: K, value: WorkshopInput[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    const payload: WorkshopInput = {
      ...draft,
      startAt: new Date(draft.startAt).toISOString(),
      endAt: new Date(draft.endAt).toISOString(),
      registrationDeadline: draft.registrationDeadline ? new Date(draft.registrationDeadline).toISOString() : undefined,
      learningOutcomes: outcomesText.split('\n').map((line) => line.trim()).filter(Boolean),
      venue: draft.venue?.trim() || undefined,
      city: draft.city?.trim() || undefined,
      onlinePlatform: draft.onlinePlatform?.trim() || undefined,
      instructorName: draft.instructorName?.trim() || undefined,
      language: draft.language?.trim() || undefined,
      targetAudience: draft.targetAudience?.trim() || undefined,
      prerequisites: draft.prerequisites?.trim() || undefined,
      capacity: draft.capacity || undefined,
      coverImageUrl: draft.coverImageUrl?.trim() || undefined,
    }
    try {
      const saved = workshop ? await workshopService.update(workshop.id, payload) : await workshopService.create(payload)
      toast.success(t('adminWorkshops.saved'))
      onSaved(saved)
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || t('adminWorkshops.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const textField = (key: keyof WorkshopInput, label: string, required = false, type = 'text') => {
    const value = draft[key]
    return (
      <label className='block text-sm font-medium text-gray-700'>
        {t(`adminWorkshops.${label}`)}{required ? ' *' : ''}
        <input
          required={required}
          type={type}
          className={`${inputClass} mt-1`}
          value={typeof value === 'string' || typeof value === 'number' ? value : ''}
          onChange={(event) => {
            if (key === 'durationDays' || key === 'feeAmount' || key === 'capacity') {
              const next = event.target.value === '' && key === 'capacity' ? undefined : Number(event.target.value)
              setField(key, next as WorkshopInput[typeof key])
            } else {
              setField(key, event.target.value as WorkshopInput[typeof key])
            }
          }}
          min={
            key === 'durationDays' ? 1
              : key === 'feeAmount' || key === 'capacity' ? 0
                : key === 'endAt' ? draft.startAt || undefined
                  : undefined
          }
          max={key === 'registrationDeadline' ? draft.startAt || undefined : undefined}
        />
      </label>
    )
  }

  const longField = (key: 'description' | 'venue' | 'onlinePlatform' | 'targetAudience' | 'prerequisites', label: string, required = false) => (
    <label className='block text-sm font-medium text-gray-700'>
      {t(`adminWorkshops.${label}`)}{required ? ' *' : ''}
      <textarea required={required} rows={key === 'description' ? 4 : 2} className={`${inputClass} mt-1`} value={draft[key] ?? ''} onChange={(event) => setField(key, event.target.value)} />
    </label>
  )

  return (
    <div className='fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4'>
      <div className='mx-auto my-6 w-full max-w-4xl rounded-2xl bg-white shadow-2xl'>
        <div className='flex items-center justify-between border-b border-gray-200 px-6 py-4'>
          <h3 className='text-lg font-bold text-gray-900'>{t(workshop ? 'adminWorkshops.editorEdit' : 'adminWorkshops.editorNew')}</h3>
          <button type='button' onClick={onClose} disabled={saving} className='text-gray-500 hover:text-gray-900'>✕</button>
        </div>
        <form onSubmit={save} className='space-y-5 px-6 py-5'>
          {textField('title', 'titleField', true)}
          {longField('description', 'description', true)}
          <label className='block text-sm font-medium text-gray-700'>
            {t('adminWorkshops.outcomes')}
            <textarea rows={4} className={`${inputClass} mt-1`} value={outcomesText} onChange={(event) => setOutcomesText(event.target.value)} />
            <span className='mt-1 block text-xs font-normal text-gray-500'>{t('adminWorkshops.outcomesHint')}</span>
          </label>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {textField('durationDays', 'duration', true, 'number')}
            <label className='block text-sm font-medium text-gray-700'>
              {t('adminWorkshops.mode')}
              <select className={`${inputClass} mt-1`} value={draft.mode} onChange={(event) => setField('mode', event.target.value as WorkshopMode)}>
                <option value='ONLINE'>{t('adminWorkshops.online')}</option>
                <option value='OFFLINE'>{t('adminWorkshops.offline')}</option>
                <option value='HYBRID'>{t('adminWorkshops.hybrid')}</option>
              </select>
            </label>
            {textField('startAt', 'startAt', true, 'datetime-local')}
            {textField('endAt', 'endAt', true, 'datetime-local')}
            {textField('registrationDeadline', 'deadline', false, 'datetime-local')}
            {textField('instructorName', 'instructor')}
            {textField('language', 'language')}
            {textField('city', 'city')}
            {textField('venue', 'venue', draft.status === 'PUBLISHED' && draft.mode !== 'ONLINE')}
            {textField('onlinePlatform', 'onlinePlatform', draft.status === 'PUBLISHED' && draft.mode !== 'OFFLINE')}
            {textField('feeAmount', 'fee', true, 'number')}
            {textField('capacity', 'capacity', false, 'number')}
            {textField('coverImageUrl', 'image', false, 'url')}
          </div>
          {longField('targetAudience', 'audience')}
          {longField('prerequisites', 'prerequisites')}
          <div className='flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg bg-gray-50 p-4'>
            <label className='flex items-center gap-2 text-sm font-medium text-gray-700'>
              <input type='checkbox' checked={draft.showOnLanding} onChange={(event) => setField('showOnLanding', event.target.checked)} />
              {t('adminWorkshops.showOnLanding')}
            </label>
            <label className='flex items-center gap-2 text-sm font-medium text-gray-700'>
              {t('adminWorkshops.status')}
              <select className='rounded-md border border-gray-300 px-2 py-1' value={draft.status} onChange={(event) => setField('status', event.target.value as WorkshopStatus)}>
                <option value='DRAFT'>{t('adminWorkshops.draft')}</option>
                <option value='PUBLISHED'>{t('adminWorkshops.published')}</option>
                <option value='CANCELLED'>{t('adminWorkshops.cancelled')}</option>
              </select>
            </label>
          </div>
          <div className='flex justify-end gap-3 border-t border-gray-100 pt-4'>
            <button type='button' onClick={onClose} disabled={saving} className='rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700'>{t('workshops.cancel')}</button>
            <button type='submit' disabled={saving} className='rounded-lg bg-[#E36A3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C95428] disabled:opacity-60'>
              {saving ? t('adminWorkshops.saving') : t('adminWorkshops.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const SuperAdminWorkshopsPage: React.FC = () => {
  const { t, tEnum } = useTranslation()
  const [workshops, setWorkshops] = useState<Workshop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [editing, setEditing] = useState<Workshop | null | undefined>(undefined)
  const [selected, setSelected] = useState<Workshop | null>(null)
  const [registrations, setRegistrations] = useState<WorkshopRegistration[]>([])
  const [registrationsLoading, setRegistrationsLoading] = useState(false)
  const [registrationsError, setRegistrationsError] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(false)
      setWorkshops(await workshopService.list())
    } catch (loadError) {
      console.error('Failed to load workshops:', loadError)
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const openRegistrations = async (workshop: Workshop) => {
    setSelected(workshop)
    setRegistrationsLoading(true)
    setRegistrationsError(false)
    try {
      setRegistrations(await workshopService.registrations(workshop.id))
    } catch (loadError) {
      console.error('Failed to load workshop registrations:', loadError)
      setRegistrationsError(true)
      toast.error(t('adminWorkshops.registrationsFailed'))
    } finally {
      setRegistrationsLoading(false)
    }
  }

  const remove = async (workshop: Workshop) => {
    if (!window.confirm(t('adminWorkshops.confirmDelete'))) return
    try {
      await workshopService.delete(workshop.id)
      setWorkshops((current) => current.filter((item) => item.id !== workshop.id))
      if (selected?.id === workshop.id) setSelected(null)
      toast.success(t('adminWorkshops.deleted'))
    } catch (deleteError: any) {
      toast.error(deleteError.response?.data?.message || t('adminWorkshops.deleteFailed'))
    }
  }

  const togglePublished = async (workshop: Workshop) => {
    const published = workshop.status !== 'PUBLISHED'
    try {
      const updated = await workshopService.publish(workshop.id, published)
      setWorkshops((current) => current.map((item) => item.id === workshop.id ? updated : item))
      toast.success(t(published ? 'adminWorkshops.publishedSuccess' : 'adminWorkshops.unpublishedSuccess'))
    } catch (publishError: any) {
      toast.error(publishError.response?.data?.message || publishError.message || t('adminWorkshops.publishFailed'))
    }
  }

  const handleSaved = (saved: Workshop) => {
    setWorkshops((current) => {
      const index = current.findIndex((item) => item.id === saved.id)
      if (index < 0) return [saved, ...current]
      return current.map((item) => item.id === saved.id ? saved : item)
    })
    setEditing(undefined)
  }

  return (
    <div className='space-y-6 p-4 sm:p-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h2 className='text-2xl font-bold text-gray-900'>{t('adminWorkshops.title')}</h2>
          <p className='mt-1 text-sm text-gray-500'>{t('adminWorkshops.subtitle')}</p>
        </div>
        <button onClick={() => setEditing(null)} className='rounded-lg bg-[#E36A3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C95428]'>
          + {t('adminWorkshops.new')}
        </button>
      </div>

      <div className='overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm'>
        {loading ? (
          <p className='py-16 text-center text-sm text-gray-500'>{t('adminWorkshops.loading')}</p>
        ) : error ? (
          <div className='py-16 text-center'>
            <p role='alert' className='text-sm text-red-600'>{t('adminWorkshops.loadFailed')}</p>
            <button onClick={() => void load()} className='mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm'>{t('adminWorkshops.retry')}</button>
          </div>
        ) : workshops.length === 0 ? (
          <p className='py-16 text-center text-sm text-gray-500'>{t('adminWorkshops.empty')}</p>
        ) : (
          <table className='min-w-full divide-y divide-gray-200'>
            <thead className='bg-gray-50'>
              <tr>
                {['tableWorkshop', 'tableDate', 'tableFormat', 'tableFee', 'tableStatus', 'tableActions'].map((key) => (
                  <th key={key} className='whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500'>{t(`adminWorkshops.${key}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-100'>
              {workshops.map((workshop) => (
                <tr key={workshop.id} className='hover:bg-gray-50'>
                  <td className='min-w-52 px-4 py-4'>
                    <p className='font-semibold text-gray-900'>{workshop.title}</p>
                    <p className='mt-1 text-xs text-gray-500'>{t('adminWorkshops.count', { count: workshop.registeredCount ?? 0 })}</p>
                  </td>
                  <td className='whitespace-nowrap px-4 py-4 text-sm text-gray-600'>{formatDate(workshop.startAt)}</td>
                  <td className='whitespace-nowrap px-4 py-4 text-sm text-gray-600'>{t(`adminWorkshops.${workshop.mode.toLowerCase()}`)}</td>
                  <td className='whitespace-nowrap px-4 py-4 text-sm text-gray-600'>₹{workshop.feeAmount.toLocaleString('en-IN')}</td>
                  <td className='whitespace-nowrap px-4 py-4'><span className='rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700'>{t(`adminWorkshops.${workshop.status.toLowerCase()}`)}</span></td>
                  <td className='whitespace-nowrap px-4 py-4 text-sm'>
                    <button onClick={() => void openRegistrations(workshop)} className='mr-3 inline-flex items-center gap-1 font-medium text-orange-700 hover:underline'><Users className='h-4 w-4' />{t('adminWorkshops.registrations')}</button>
                    <button onClick={() => setEditing(workshop)} className='mr-3 font-medium text-gray-700 hover:underline'>{t('adminWorkshops.edit')}</button>
                    <button onClick={() => void togglePublished(workshop)} className='mr-3 font-medium text-blue-700 hover:underline'>
                      {t(workshop.status === 'PUBLISHED' ? 'adminWorkshops.unpublish' : 'adminWorkshops.publish')}
                    </button>
                    <button onClick={() => void remove(workshop)} className='font-medium text-red-600 hover:underline'>{t('adminWorkshops.delete')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <section className='overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm'>
          <div className='flex items-center justify-between border-b border-gray-200 px-5 py-4'>
            <div>
              <h3 className='font-bold text-gray-900'>{selected.title} — {t('adminWorkshops.registrations')}</h3>
              <p className='mt-1 text-xs text-gray-500'>{t('adminWorkshops.count', { count: registrations.length })}</p>
            </div>
            <button onClick={() => setSelected(null)} className='rounded-lg border border-gray-300 px-3 py-1.5 text-sm'>{t('workshops.close')}</button>
          </div>
          {registrationsLoading ? <p className='py-10 text-center text-sm text-gray-500'>{t('adminWorkshops.loading')}</p> : registrationsError ? (
            <p role='alert' className='py-10 text-center text-sm text-red-600'>{t('adminWorkshops.registrationsFailed')}</p>
          ) : registrations.length === 0 ? <p className='py-10 text-center text-sm text-gray-500'>{t('adminWorkshops.noRegistrations')}</p> : (
            <table className='min-w-full divide-y divide-gray-200'>
              <thead className='bg-gray-50'><tr>
                {['attendee', 'contact', 'payment', 'amount', 'registeredAt'].map((key) => <th key={key} className='px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500'>{t(`adminWorkshops.${key}`)}</th>)}
              </tr></thead>
              <tbody className='divide-y divide-gray-100'>{registrations.map((registration) => (
                <tr key={registration.id}>
                  <td className='px-4 py-3 text-sm font-medium text-gray-900'>{registration.fullName}</td>
                  <td className='px-4 py-3 text-sm text-gray-600'>{registration.email}<br />{registration.mobile}</td>
                  <td className='px-4 py-3 text-sm text-gray-600'>{tEnum(registration.paymentStatus)}</td>
                  <td className='whitespace-nowrap px-4 py-3 text-sm text-gray-600'>₹{registration.amount.toLocaleString('en-IN')}</td>
                  <td className='whitespace-nowrap px-4 py-3 text-sm text-gray-600'>{formatDate(registration.registeredAt)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}

      {editing !== undefined && <WorkshopEditor workshop={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />}
    </div>
  )
}

export default SuperAdminWorkshopsPage
