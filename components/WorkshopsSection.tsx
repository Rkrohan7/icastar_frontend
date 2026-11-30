import React, { FormEvent, useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Monitor, Users } from 'lucide-react'
import { useTranslation, dateLocale } from '@/i18n'
import {
  getPublicWorkshops,
  PublicWorkshopList,
  registerForWorkshop,
  Workshop,
  WorkshopRegistrationInput,
} from '@/services/workshopService'

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(dateLocale('en-IN'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString(dateLocale('en-IN'), { hour: 'numeric', minute: '2-digit' })

const modeKey = { ONLINE: 'online', OFFLINE: 'offline', HYBRID: 'hybrid' } as const

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100'

const RegistrationDialog: React.FC<{
  workshop: Workshop
  paymentsEnabled: boolean
  onClose: () => void
}> = ({ workshop, paymentsEnabled, onClose }) => {
  const { t } = useTranslation()
  const [values, setValues] = useState<WorkshopRegistrationInput>({ fullName: '', email: '', mobile: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const result = await registerForWorkshop(workshop.id, values)
      if (result.paymentRequired) {
        if (!paymentsEnabled || !result.checkoutUrl) {
          throw new Error(t('workshops.paymentUnavailable'))
        }
        const checkout = new URL(result.checkoutUrl)
        if (checkout.protocol !== 'https:') {
          throw new Error(t('workshops.paymentUnavailable'))
        }
        window.location.assign(checkout.toString())
        return
      }
      setComplete(true)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('workshops.registrationFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4' role='presentation'>
      <div role='dialog' aria-modal='true' aria-labelledby='workshop-register-title' className='w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl'>
        <h3 id='workshop-register-title' className='text-xl font-bold text-gray-900'>
          {complete ? t('workshops.registrationSuccess') : t('workshops.registrationTitle', { title: workshop.title })}
        </h3>
        {complete ? (
          <button onClick={onClose} className='mt-6 rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700'>
            {t('workshops.close')}
          </button>
        ) : (
          <form onSubmit={submit} className='mt-5 space-y-4'>
            {(['fullName', 'email', 'mobile'] as const).map((field) => (
              <label key={field} className='block text-sm font-medium text-gray-700'>
                {t(`workshops.${field === 'fullName' ? 'name' : field}`)}
                <input
                  required
                  className={`${inputClass} mt-1`}
                  type={field === 'email' ? 'email' : 'text'}
                  autoComplete={field === 'fullName' ? 'name' : field === 'mobile' ? 'tel' : 'email'}
                  value={values[field]}
                  onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))}
                />
              </label>
            ))}
            {error && <p role='alert' className='text-sm text-red-600'>{error}</p>}
            <div className='flex justify-end gap-3 pt-2'>
              <button type='button' onClick={onClose} disabled={submitting} className='rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700'>
                {t('workshops.cancel')}
              </button>
              <button type='submit' disabled={submitting} className='rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60'>
                {submitting ? t('workshops.submitting') : paymentsEnabled ? t('workshops.continuePayment') : t('workshops.completeRegistration')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

const WorkshopsSection: React.FC = () => {
  const { t } = useTranslation()
  const [result, setResult] = useState<PublicWorkshopList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState<Workshop | null>(null)

  useEffect(() => {
    let active = true
    getPublicWorkshops()
      .then((response) => {
        if (active) setResult(response)
      })
      .catch((loadError) => {
        console.error('Failed to load public workshops:', loadError)
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  if (!loading && result && !result.workshopsEnabled) return null
  const visibleWorkshops = result?.items.filter((workshop) => workshop.status === 'PUBLISHED' && workshop.showOnLanding) ?? []

  return (
    <section className='border-y border-gray-100 bg-white py-16 sm:py-20'>
      <div className='container mx-auto px-4'>
        <div className='mb-10 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <p className='mb-2 text-sm font-bold uppercase tracking-widest text-orange-600'>iCastar</p>
            <h2 className='text-3xl font-bold text-gray-900 sm:text-4xl'>{t('workshops.title')}</h2>
            <p className='mt-3 max-w-2xl text-gray-600'>{t('workshops.subtitle')}</p>
          </div>
        </div>

        {loading ? (
          <p className='py-10 text-center text-sm text-gray-500'>{t('workshops.loading')}</p>
        ) : error ? (
          <p role='alert' className='rounded-xl bg-red-50 px-4 py-6 text-center text-sm text-red-700'>{t('workshops.loadFailed')}</p>
        ) : visibleWorkshops.length === 0 ? (
          <p className='rounded-xl bg-gray-50 px-4 py-8 text-center text-sm text-gray-500'>{t('workshops.empty')}</p>
        ) : (
          <div className='grid gap-6 md:grid-cols-2 xl:grid-cols-3'>
            {visibleWorkshops.map((workshop) => {
              const soldOut = typeof workshop.capacity === 'number' && (workshop.registeredCount ?? 0) >= workshop.capacity
              return (
                <article key={workshop.id} className='overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg'>
                  <div className='relative h-48 bg-orange-50'>
                    {workshop.coverImageUrl ? (
                      <img src={workshop.coverImageUrl} alt='' className='h-full w-full object-cover' />
                    ) : (
                      <div className='flex h-full items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 text-5xl font-bold text-orange-300'>
                        {workshop.title.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <span className='absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-orange-700 shadow-sm'>
                      {t(`workshops.${modeKey[workshop.mode]}`)}
                    </span>
                  </div>
                  <div className='space-y-4 p-5'>
                    <div className='flex items-start justify-between gap-3'>
                      <h3 className='text-xl font-bold leading-snug text-gray-900'>{workshop.title}</h3>
                      <span className='shrink-0 rounded-lg bg-orange-50 px-3 py-1 text-sm font-bold text-orange-700'>
                        {result.paymentsEnabled ? t('workshops.fee', { amount: workshop.feeAmount.toLocaleString('en-IN') }) : t('workshops.free')}
                      </span>
                    </div>
                    <p className='line-clamp-3 text-sm leading-6 text-gray-600'>{workshop.description}</p>
                    <div className='grid grid-cols-2 gap-3 text-xs text-gray-600'>
                      <span className='flex items-center gap-2'><CalendarDays className='h-4 w-4 text-orange-600' />{formatDate(workshop.startAt)}</span>
                      <span className='flex items-center gap-2'><Clock3 className='h-4 w-4 text-orange-600' />{t('workshops.days', { count: workshop.durationDays })}</span>
                      <span className='flex items-center gap-2'><Clock3 className='h-4 w-4 text-orange-600' />{formatTime(workshop.startAt)}–{formatTime(workshop.endAt)}</span>
                      <span className='flex items-center gap-2'><MapPin className='h-4 w-4 text-orange-600' />{workshop.venue || workshop.city || t(`workshops.${modeKey[workshop.mode]}`)}</span>
                      {workshop.capacity != null && (
                        <span className='flex items-center gap-2'><Users className='h-4 w-4 text-orange-600' />{t('workshops.seats', { count: Math.max(0, workshop.capacity - (workshop.registeredCount ?? 0)) })}</span>
                      )}
                    </div>
                    {workshop.city && workshop.venue && <p className='text-xs text-gray-500'>{workshop.city}</p>}
                    {workshop.onlinePlatform && <p className='text-xs text-gray-600'>{workshop.onlinePlatform}</p>}
                    {workshop.instructorName && <p className='text-sm font-semibold text-gray-700'>{t('workshops.instructor', { name: workshop.instructorName })}</p>}
                    {workshop.language && <p className='text-xs text-gray-600'>{t('workshops.language')}: {workshop.language}</p>}
                    {workshop.targetAudience && <p className='text-sm text-gray-600'>{workshop.targetAudience}</p>}
                    {workshop.prerequisites && <p className='text-xs text-gray-500'>{t('workshops.prerequisites')}: {workshop.prerequisites}</p>}
                    {workshop.learningOutcomes.length > 0 && (
                      <div className='border-t border-gray-100 pt-3'>
                        <p className='mb-2 text-xs font-bold uppercase tracking-wide text-gray-500'>{t('workshops.outcomes')}</p>
                        <ul className='space-y-1 text-sm text-gray-700'>
                          {workshop.learningOutcomes.slice(0, 3).map((outcome) => <li key={outcome}>• {outcome}</li>)}
                        </ul>
                        {workshop.learningOutcomes.length > 3 && <p className='mt-1 text-xs text-orange-700'>{t('workshops.more', { count: workshop.learningOutcomes.length - 3 })}</p>}
                      </div>
                    )}
                    <button
                      type='button'
                      disabled={soldOut}
                      onClick={() => setSelected(workshop)}
                      className='flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-gray-300'>
                      <Monitor className='h-4 w-4' />{soldOut ? t('workshops.full') : t('workshops.register')}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
      {selected && result && (
        <RegistrationDialog
          workshop={selected}
          paymentsEnabled={result.paymentsEnabled}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}

export default WorkshopsSection
