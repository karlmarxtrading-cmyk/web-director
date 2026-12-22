import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

globalThis.structuredClone ??= (v) => JSON.parse(JSON.stringify(v)) as never
if (!HTMLDialogElement.prototype.showModal) { HTMLDialogElement.prototype.showModal = function () { this.open = true }; HTMLDialogElement.prototype.close = function () { this.open = false } }
Element.prototype.scrollIntoView = () => undefined
afterEach(cleanup)
