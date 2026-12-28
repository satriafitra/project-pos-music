import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutGroup, motion } from 'motion/react'
import { startOfDay } from 'date-fns'
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Button, Empty, IconButton, PageHead, Segmented, Tag } from '../components/ui'
import JobForm from '../features/service/JobForm'
import { formatDate, rupiah } from '../lib/format'
import { JOB_STAGES, useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

function JobCard({ job, onEdit, onDragStart, onDragEnd, dragging }) {
  const customers = useShop((s) => s.customers)
  const moveJob = useShop((s) => s.moveJob)
  const addJobToCart = useShop((s) => s.addJobToCart)
  const inCart = useShop((s) => s.cart.lines.some((l) => l.jobId === job.id))
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()
  const at = JOB_STAGES.findIndex((s) => s.id === job.stage)
  const late = job.stage !== 'siap' && new Date(job.due) < startOfDay(new Date())
  const owner = customers.find((c) => c.id === job.customerId)

  const shift = (by) => {
    const next = JOB_STAGES[at + by]
    moveJob(job.id, next.id)
    toast(`${job.instrument} pindah ke ${next.label}.`)
  }

  return (
    <motion.li layoutId={job.id} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
      <article
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', job.id)
          e.dataTransfer.effectAllowed = 'move'
          onDragStart(job.id)
        }}
        onDragEnd={onDragEnd}
        className={clsx('cursor-grab rounded-panel bg-panel p-4 active:cursor-grabbing', dragging && 'opacity-40')}
      >
        <button type="button" onClick={() => onEdit(job)} className="block w-full text-left hover:[&_h3]:underline">
          <h3 className="font-semibold leading-snug">{job.instrument}</h3>
          <p className="slim text-sm text-soft">
            {owner?.name ?? 'Tanpa pelanggan'}, {job.no}
          </p>
          <p className="mt-2">{job.issue}</p>
        </button>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span>{job.cost ? rupiah(job.cost) : 'Belum ditaksir'}</span>
          {late ? <Tag tone="act">Telat sejak {formatDate(job.due, 'd MMM')}</Tag> : <span className="text-sm text-soft">Janji {formatDate(job.due, 'd MMM')}</span>}
        </div>
        <div className="mt-2 flex items-center justify-between gap-1">
          <IconButton label={at > 0 ? `Mundurkan ke ${JOB_STAGES[at - 1].label}` : 'Sudah di tahap pertama'} icon={ArrowLeftIcon} disabled={at === 0} onClick={() => shift(-1)} className="-ml-2" />
          {job.stage === 'siap' ? (
            <Button
              variant="main"
              disabled={!job.cost}
              onClick={() => {
                addJobToCart(job)
                navigate('/kasir')
              }}
            >
              {inCart ? 'Lihat di nota' : 'Tagih di kasir'}
            </Button>
          ) : (
            <IconButton label={`Majukan ke ${JOB_STAGES[at + 1].label}`} icon={ArrowRightIcon} onClick={() => shift(1)} className="-mr-2" />
          )}
        </div>
      </article>
    </motion.li>
  )
}

export default function Service() {
  const jobs = useShop((s) => s.jobs)
  const moveJob = useShop((s) => s.moveJob)
  const [editing, setEditing] = useState(null)
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const [tab, setTab] = useState('diterima')
  const active = jobs.filter((j) => j.stage !== 'selesai')
  const finished = jobs.length - active.length

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:py-8 xl:px-6">
      <PageHead title="Servis" note={`${active.length} alat di meja kerja${finished ? `, ${finished} sudah diambil` : ''}. Seret kartu atau pakai tombol panah untuk memindahkan tahap.`}>
        <Button variant="main" icon={PlusIcon} onClick={() => setEditing({})}>
          Terima servis
        </Button>
      </PageHead>

      {active.length === 0 ? (
        <Empty title="Meja kerja kosong" body="Terima gitar pertama untuk disetel, diperbaiki, atau diganti senarnya.">
          <Button variant="main" onClick={() => setEditing({})}>
            Terima servis
          </Button>
        </Empty>
      ) : (
        <>
          <Segmented
            label="Tahap servis"
            className="mb-4 grid! w-full grid-cols-2 sm:grid-cols-4 lg:hidden!"
            options={JOB_STAGES.map((s) => ({ id: s.id, label: `${s.label} (${active.filter((j) => j.stage === s.id).length})` }))}
            value={tab}
            onChange={setTab}
          />
          <LayoutGroup>
            <div className="grid gap-5 lg:grid-cols-4">
              {JOB_STAGES.map((stage) => {
                const list = active.filter((j) => j.stage === stage.id)
                return (
                  <section
                    key={stage.id}
                    aria-label={stage.label}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setOver(stage.id)
                    }}
                    onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
                    onDrop={(e) => {
                      e.preventDefault()
                      const id = e.dataTransfer.getData('text/plain')
                      const found = jobs.find((j) => j.id === id)
                      if (found && found.stage !== stage.id) moveJob(id, stage.id)
                      setOver(null)
                      setDrag(null)
                    }}
                    className={clsx('rounded-panel lg:min-h-96 lg:bg-sunken lg:p-3', tab !== stage.id && 'max-lg:hidden', over === stage.id && drag && 'outline-2 outline-dashed outline-pine')}
                  >
                    <h2 className="mb-3 hidden items-center justify-between px-2 pt-1 font-semibold lg:flex">
                      {stage.label}
                      <span className="grid size-7 place-items-center rounded-full bg-pine text-sm text-on-pine">{list.length}</span>
                    </h2>
                    <ul className="space-y-3">
                      {list.map((j) => (
                        <JobCard key={j.id} job={j} dragging={drag === j.id} onEdit={setEditing} onDragStart={setDrag} onDragEnd={() => { setDrag(null); setOver(null) }} />
                      ))}
                    </ul>
                    {list.length === 0 && <p className="py-2 text-soft">Tidak ada alat di tahap ini.</p>}
                  </section>
                )
              })}
            </div>
          </LayoutGroup>
        </>
      )}
      {editing && <JobForm job={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
