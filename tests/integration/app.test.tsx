import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, expect, it, vi } from 'vitest'
import { App } from '../../src/app/App.tsx'
import { adopt, boot, dispatch, download, finishEngines, startNew, undo, useWork } from '../../src/app/store.ts'
import { pecahan } from '../fixtures/pecahan.ts'

beforeAll(() => { URL.createObjectURL = vi.fn(() => 'blob:uji'); URL.revokeObjectURL = vi.fn(); HTMLAnchorElement.prototype.click = vi.fn() })

it('tujuan kosong ditahan, lalu halaman pertama terbuka dengan fokus pada nama', async () => {
  const user = userEvent.setup()
  render(<div id="editor"><App /></div>)
  await act(() => boot())
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  expect(await screen.findByText('Tulis dulu apa yang ingin dibuat.')).toBeTruthy()
  await user.type(screen.getByLabelText('Ceritakan apa yang dilakukan orang di aplikasimu'), 'Siswa berlatih.')
  await user.click(screen.getByRole('button', { name: 'Lanjut' }))
  await waitFor(() => expect(document.activeElement?.id).toMatch(/-name$/))
  await user.type(screen.getByLabelText('Nama halaman'), 'Beranda')
  await user.click(screen.getByRole('button', { name: 'Pilih desain Soal fokus penuh' }))
  expect(within(screen.getByRole('article', { name: /Beranda/ })).getAllByRole('button', { name: /belum lengkap/ }).length).toBeGreaterThan(2)
})

it('ekspor tidak mengubah revisi, revisi baru menandai hasil lama, undo kembali', async () => {
  await adopt(pecahan().p)
  const before = useWork.getState().project
  expect(await finishEngines()).toEqual([])
  const s = useWork.getState()
  expect([s.exportStatus, s.project.revision, s.document?.revision]).toEqual(['available', before.revision, before.revision])
  const text = s.document?.text
  await finishEngines()
  expect(useWork.getState().document?.text).toBe(text)
  download('md')
  expect(useWork.getState().project).toBe(before)
  dispatch({ op: 'project/update', patch: { purpose: 'Lain' } })
  expect(useWork.getState().exportStatus).toBe('stale')
  undo()
  expect(useWork.getState().project.purpose).toBe(before.purpose)
  expect(useWork.getState().project.revision).toBe(before.revision + 2)
})

it('pekerjaan yang gagal disimpan tidak dapat ditinggalkan tanpa cadangan', async () => {
  await adopt(pecahan().p)
  const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw new DOMException('penuh', 'QuotaExceededError') })
  dispatch({ op: 'project/update', patch: { name: 'Belum tersimpan' } })
  await waitFor(() => expect(useWork.getState().save).toBe('memory-only'))
  expect(await startNew()).toBe(false)
  expect(useWork.getState().project.name).toBe('Belum tersimpan')
  put.mockRestore()
})
