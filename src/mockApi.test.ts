import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MockAPI } from './mockApi'
import { ValidationError } from './types'
import type { ListableTask } from './types'

vi.spyOn(Math, 'random').mockReturnValue(0.5)

const makeTasks = (): ListableTask[] => [
  { id: 'task-1', title: 'Fix the roof', status: 'Open', taskType: 'Todo', priority: 'Normal', dueDate: '2026-03-10', startedAt: null, endedAt: null, createdAt: Date.now(), updatedAt: Date.now(), photoCount: 0, featuredPhotoUrl: null, tags: [], updatesCount: 0, lastCommentCreatedAt: null, coordinatorId: null, coordinatorName: null, coordinatorInitials: null, assignedToId: null, assignedToName: null, assignedToInitials: null, projectId: 'proj-1', projectName: 'Test Project', workOrderId: null, workOrderNumber: null, areaName: 'Exterior', number: 'T-001' },
  { id: 'task-2', title: 'Paint the walls', status: 'InProgress', taskType: 'Todo', priority: 'Normal', dueDate: '2026-03-15', startedAt: null, endedAt: null, createdAt: Date.now(), updatedAt: Date.now(), photoCount: 0, featuredPhotoUrl: null, tags: [], updatesCount: 0, lastCommentCreatedAt: null, coordinatorId: null, coordinatorName: null, coordinatorInitials: null, assignedToId: null, assignedToName: null, assignedToInitials: null, projectId: 'proj-1', projectName: 'Test Project', workOrderId: null, workOrderNumber: null, areaName: 'Interior', number: 'T-002' },
]

describe('MockAPI', () => {
  let api: MockAPI
  beforeEach(() => { api = new MockAPI(makeTasks()) })

  describe('updateTask', () => {
    it('updates the task title successfully', async () => {
      const updated = await api.updateTask('task-1', { title: 'Fix the roof properly' })
      expect(updated.title).toBe('Fix the roof properly')
    })
    it('returns the full updated task object', async () => {
      const updated = await api.updateTask('task-1', { title: 'New title' })
      expect(updated.id).toBe('task-1')
      expect(updated.projectName).toBe('Test Project')
    })
    it('rejects an empty title', async () => {
      await expect(api.updateTask('task-1', { title: '   ' })).rejects.toBeInstanceOf(ValidationError)
    })
    it('rejects if task does not exist', async () => {
      await expect(api.updateTask('task-999', { title: 'Ghost' })).rejects.toBeInstanceOf(ValidationError)
    })
    it('updates the status', async () => {
      const updated = await api.updateTask('task-1', { status: 'Completed' })
      expect(updated.status).toBe('Completed')
    })
  })

  describe('updateTasksBatch', () => {
    it('updates all provided tasks', async () => {
      const updated = await api.updateTasksBatch(['task-1', 'task-2'], { status: 'Completed' })
      expect(updated).toHaveLength(2)
      updated.forEach(t => expect(t.status).toBe('Completed'))
    })
    it('rejects if any taskId does not exist', async () => {
      await expect(api.updateTasksBatch(['task-1', 'task-999'], { status: 'Completed' })).rejects.toBeInstanceOf(ValidationError)
      expect(api.getTask('task-1')?.status).toBe('Open')
    })
    it('returns updated task objects with new values', async () => {
      const updated = await api.updateTasksBatch(['task-1'], { areaName: 'Rooftop' })
      expect(updated[0].areaName).toBe('Rooftop')
    })
    it('can update multiple fields at once', async () => {
      const updated = await api.updateTasksBatch(['task-2'], { status: 'Completed', areaName: 'Exterior' })
      expect(updated[0].status).toBe('Completed')
      expect(updated[0].areaName).toBe('Exterior')
    })
  })

  describe('getTask', () => {
    it('returns the task by id', () => { expect(api.getTask('task-1')?.title).toBe('Fix the roof') })
    it('returns undefined for unknown id', () => { expect(api.getTask('task-999')).toBeUndefined() })
  })

  describe('getAllTasks', () => {
    it('returns all tasks', () => { expect(api.getAllTasks()).toHaveLength(2) })
  })
})
