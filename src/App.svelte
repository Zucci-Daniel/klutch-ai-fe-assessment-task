<script lang="ts">
  import {onMount} from 'svelte'
  import type {ListableTask, TaskTableColumnConfig, TaskStatus} from './types'
  import {MOCK_TASKS} from './mockData'
  import {initializeMockAPI, getMockAPI} from './mockApi'
  import TaskTableRow from './components/TaskTableRow.svelte'
  let tasks: ListableTask[] = []
  let selectedTaskIds = new Set<string>()
  let isBatchUpdating = false, batchError = '', batchSuccess = ''
  let batchStatus = '', batchDueDate = '', batchArea = ''
  const STATUSES: TaskStatus[] = ['Open', 'InProgress', 'InReview', 'Completed', 'Canceled']
  const columnConfig: TaskTableColumnConfig = {
    showCheckbox: true,
    showStatus: true,
    showNumber: true,
    showTitle: true,
    showProjectName: true,
    showDueDate: true,
    showCoordinator: true,
    showAssignedTo: true,
    showUpdates: true,
    showTags: true,
    showWorkOrder: true,
    showArea: true,
  }
  onMount(() => {
    initializeMockAPI(MOCK_TASKS)
    const api = getMockAPI()
    tasks = api.getAllTasks()
  })
  function handleTaskSelected(event: CustomEvent<ListableTask>): void {
    console.log('Task selected:', event.detail)
    alert(`Opened task: ${event.detail.title}`)
  }
  function handleTaskUpdated(event: CustomEvent<ListableTask>): void {
    const updatedTask = event.detail
    tasks = tasks.map(t => t.id === updatedTask.id ? updatedTask : t)
  }
  function handleCheckboxChange(event: CustomEvent<{
    taskId: string
    selected: boolean
    shiftKey: boolean
    rowIndex?: number
  }>): void {
    const {taskId, selected, shiftKey, rowIndex} = event.detail
    if (shiftKey && rowIndex !== undefined && selectedTaskIds.size > 0) {
      const anchor = tasks.findIndex(t => selectedTaskIds.has(t.id))
      const newSet = new Set(selectedTaskIds)
      tasks.slice(Math.min(anchor, rowIndex), Math.max(anchor, rowIndex) + 1).forEach(t => newSet.add(t.id))
      selectedTaskIds = newSet
    } else {
      const newSet = new Set(selectedTaskIds)
      if (selected) {
        newSet.add(taskId)
      } else {
        newSet.delete(taskId)
      }
      selectedTaskIds = newSet
    }
  }
  function selectAll(): void {
    selectedTaskIds = new Set(tasks.map(t => t.id))
  }
  function clearSelection(): void {
    selectedTaskIds = new Set()
    batchStatus = ''; batchDueDate = ''; batchArea = ''; batchError = ''; batchSuccess = ''
  }
  $: hasChanges = !!(batchStatus || batchDueDate || batchArea.trim())
  async function applyBatchChanges() {
    if (!hasChanges) return
    const updates: Partial<ListableTask> = {}
    if (batchStatus) updates.status = batchStatus as TaskStatus
    if (batchDueDate) updates.dueDate = batchDueDate
    if (batchArea.trim()) updates.areaName = batchArea.trim()
    isBatchUpdating = true; batchError = ''; batchSuccess = ''
    try {
      const updated = await getMockAPI().updateTasksBatch(Array.from(selectedTaskIds), updates)
      const map = new Map(updated.map(t => [t.id, t]))
      tasks = [...tasks.map(t => map.get(t.id) ?? t)]
      const fields = [batchStatus && `status to "${batchStatus}"`, batchDueDate && `due date to ${batchDueDate}`, batchArea.trim() && `area to "${batchArea.trim()}"`].filter(Boolean).join(', ')
      const titles = updated.map(t => `"${t.title}"`).join(', ')
      batchSuccess = `Updated ${fields} for ${updated.length} task${updated.length === 1 ? '' : 's'}: ${titles}.`
      selectedTaskIds = new Set(); batchStatus = ''; batchDueDate = ''; batchArea = ''
    } catch (err: any) {
      batchError = err?.messages?.[0] ?? 'Batch update failed. Please try again.'
    } finally { isBatchUpdating = false }
  }
  $: isSelectColumnVisible = selectedTaskIds.size > 0 || true
</script>
<div class="p-4">
  <div class="flex items-center justify-between gap-4" style="margin-bottom: 1rem;">
    <h1 style="font-size: 1.5rem; font-weight: 600; margin: 0;">
      Task Management Table
    </h1>
    <div class="flex gap-2">
      <button on:click={selectAll}>Select All</button>
      <button on:click={clearSelection}>Clear Selection</button>
    </div>
  </div>
  {#if selectedTaskIds.size > 0}
    <div style="margin-bottom: 1rem; background: #fff; border: 1.5px solid #e0e7ff; border-radius: 10px; padding: 1rem 1.25rem; box-shadow: 0 2px 8px rgba(99,102,241,0.07);">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem;">
        <span style="font-size: 0.85rem; font-weight: 600; color: #4f46e5; letter-spacing: 0.01em;">
          ✦ {selectedTaskIds.size} task{selectedTaskIds.size === 1 ? '' : 's'} selected — set changes below and apply
        </span>
        <button on:click={clearSelection} style="font-size: 0.8rem; color: #94a3b8; background: none; border: none; cursor: pointer; padding: 0.2rem 0.4rem; border-radius: 4px;">✕ Cancel</button>
      </div>
      <div style="display: flex; align-items: flex-end; gap: 0.85rem; flex-wrap: wrap;">
        <label style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">
          Status
          <div style="position: relative;">
            <select bind:value={batchStatus} style="appearance: none; -webkit-appearance: none; width: 100%; min-width: 145px; padding: 0.5rem 2rem 0.5rem 0.75rem; border: 1.5px solid {batchStatus ? '#4f46e5' : '#e2e8f0'}; border-radius: 8px; font-size: 0.875rem; color: {batchStatus ? '#1e293b' : '#94a3b8'}; background: white; cursor: pointer; outline: none; box-shadow: 0 1px 3px rgba(0,0,0,0.06); transition: border-color 0.15s;">
              <option value="">No change</option>
              {#each STATUSES as s}<option value={s}>{s}</option>{/each}
            </select>
            <span style="position: absolute; right: 0.6rem; top: 50%; transform: translateY(-50%); pointer-events: none; color: #94a3b8; font-size: 0.7rem;">▾</span>
          </div>
        </label>
        <label style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">
          Due Date
          <input type="date" bind:value={batchDueDate}
            style="padding: 0.5rem 0.75rem; border: 1.5px solid {batchDueDate ? '#4f46e5' : '#e2e8f0'}; border-radius: 8px; font-size: 0.875rem; color: {batchDueDate ? '#1e293b' : '#94a3b8'}; background: white; outline: none; box-shadow: 0 1px 3px rgba(0,0,0,0.06); cursor: pointer; transition: border-color 0.15s;" />
        </label>
        <label style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">
          Area
          <input type="text" bind:value={batchArea} placeholder="e.g. Exterior"
            style="padding: 0.5rem 0.75rem; border: 1.5px solid {batchArea.trim() ? '#4f46e5' : '#e2e8f0'}; border-radius: 8px; font-size: 0.875rem; color: #1e293b; background: white; outline: none; box-shadow: 0 1px 3px rgba(0,0,0,0.06); min-width: 140px; transition: border-color 0.15s;" />
        </label>
        <button
          on:click={applyBatchChanges}
          disabled={isBatchUpdating || !hasChanges}
          style="padding: 0.5rem 1.25rem; background: {hasChanges ? '#4f46e5' : '#e2e8f0'}; color: {hasChanges ? 'white' : '#94a3b8'}; border: none; border-radius: 8px; cursor: {hasChanges ? 'pointer' : 'not-allowed'}; font-size: 0.875rem; font-weight: 600; letter-spacing: 0.01em; box-shadow: {hasChanges ? '0 2px 8px rgba(79,70,229,0.25)' : 'none'}; transition: all 0.15s;"
        >
          {isBatchUpdating ? 'Saving…' : 'Apply Changes'}
        </button>
      </div>
      {#if batchError}
        <p style="margin: 0.6rem 0 0; font-size: 0.8rem; color: #ef4444; display: flex; align-items: center; gap: 0.3rem;">⚠ {batchError}</p>
      {/if}
    </div>
  {:else}
    <div class="p-4 bg-white border rounded-lg" style="margin-bottom: 1rem;">
      <strong>{selectedTaskIds.size}</strong> task{selectedTaskIds.size === 1 ? '' : 's'} selected
    </div>
  {/if}
  {#if batchSuccess}
    <div style="margin-bottom: 1rem; background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 10px; padding: 0.75rem 1.25rem; font-size: 0.875rem; color: #15803d; display: flex; align-items: flex-start; gap: 0.5rem;">
      <span style="font-size: 1rem; margin-top: 0.05rem;">✓</span>
      <span>{batchSuccess}</span>
    </div>
  {/if}
  <div class="rounded-lg shadow" style="overflow-x: auto;">
    <table>
      <thead>
        <tr>
          {#if columnConfig.showCheckbox}
            <th style="width: 50px; text-align: center;">
              <input
                type="checkbox"
                checked={selectedTaskIds.size === tasks.length && tasks.length > 0}
                indeterminate={selectedTaskIds.size > 0 && selectedTaskIds.size < tasks.length}
                on:change={(e) => {
                  if (e.currentTarget.checked) {
                    selectAll()
                  } else {
                    clearSelection()
                  }
                }}
              />
            </th>
          {/if}
          {#if columnConfig.showStatus}<th style="width: 80px;">Status</th>{/if}
          {#if columnConfig.showNumber}<th style="width: 100px;">Number</th>{/if}
          {#if columnConfig.showTitle}<th>Title</th>{/if}
          {#if columnConfig.showProjectName}<th style="width: 180px;">Project</th>{/if}
          {#if columnConfig.showDueDate}<th style="width: 120px;">Due Date</th>{/if}
          {#if columnConfig.showCoordinator}<th style="width: 80px;">Coordinator</th>{/if}
          {#if columnConfig.showAssignedTo}<th style="width: 120px;">Assigned To</th>{/if}
          {#if columnConfig.showUpdates}<th style="width: 120px;">Updates</th>{/if}
          {#if columnConfig.showTags}<th style="width: 150px;">Tags</th>{/if}
          {#if columnConfig.showWorkOrder}<th style="width: 120px;">Work Order</th>{/if}
          {#if columnConfig.showArea}<th style="width: 120px;">Area</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each tasks as task, index (task.id)}
          <TaskTableRow
            {task}
            {columnConfig}
            isSelected={selectedTaskIds.has(task.id)}
            {isSelectColumnVisible}
            rowIndex={index}
            on:selected={handleTaskSelected}
            on:updated={handleTaskUpdated}
            on:checkboxSelectionChange={handleCheckboxChange}
          />
        {/each}
      </tbody>
    </table>
  </div>
  <div class="p-4 bg-white border rounded-lg" style="margin-top: 2rem;">
    <h2 style="font-size: 1.25rem; font-weight: 600; margin-top: 0;">Your Tasks</h2>
    <ul style="line-height: 1.8;">
      <li><strong>Task 1:</strong> Implement inline editing for the task title field</li>
      <li><strong>Task 2:</strong> Add batch update API and bulk actions UI</li>
    </ul>
    <p style="margin-top: 1rem; color: #52525b;">
      <strong>Current state:</strong> Titles are read-only. Selection works but no bulk actions yet.
    </p>
  </div>
</div>