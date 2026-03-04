<script lang="ts">
  import {createEventDispatcher} from 'svelte'
  import type {ListableTask, TaskTableColumnConfig} from '../types'
  import Tr from './stubs/Tr.svelte'
  import Td from './stubs/Td.svelte'
  import StatusBadge from './stubs/StatusBadge.svelte'
  import UserAvatar from './stubs/UserAvatar.svelte'
  import Pill from './stubs/Pill.svelte'
  import MediaThumbnail from './stubs/MediaThumbnail.svelte'
  import {formatDisplayDate} from '../utils'
  import {getMockAPI} from '../mockApi'
  export let task: ListableTask
  export let columnConfig: TaskTableColumnConfig
  export let isSelected: boolean = false
  export let isSelectColumnVisible: boolean = true
  export let rowIndex: number = 0
  const dispatch = createEventDispatcher<{
    selected: ListableTask
    updated: ListableTask
    checkboxSelectionChange: {
      taskId: string
      selected: boolean
      shiftKey: boolean
      rowIndex: number
    }
  }>()
  function handleClick(): void {
    if (!isEditing) dispatch('selected', task)
  }
  function handleCheckboxChange(event: Event): void {
    const target = event.target as HTMLInputElement
    const mouseEvent = event as MouseEvent & {currentTarget: HTMLInputElement}
    dispatch('checkboxSelectionChange', {
      taskId: task.id,
      selected: target.checked,
      shiftKey: mouseEvent.shiftKey || false,
      rowIndex,
    })
  }
  // TODO: Task 1 - Implement inline editing for the title field
  // Currently the title is read-only. Add functionality to:
  // - Allow users to edit the title inline
  // - Save changes to the Mock API
  // - Handle loading and error states
  // - Allow canceling without saving
  let isEditing = false, isSaving = false, editError = '', editValue = ''
  let inputEl: HTMLInputElement
  function startEditing(e: MouseEvent) {
    e.stopPropagation()
    editValue = task.title
    editError = ''
    isEditing = true
    setTimeout(() => inputEl?.focus(), 0)
  }
  function cancelEdit() { isEditing = false; editError = '' }
  async function saveEdit() {
    if (editValue.trim() === task.title) return cancelEdit()
    isSaving = true; editError = ''
    try {
      const updated = await getMockAPI().updateTask(task.id, {title: editValue.trim()})
      dispatch('updated', updated)
      isEditing = false
    } catch (err: any) {
      editError = err?.messages?.[0] ?? 'Failed to save. Try again.'
    } finally { isSaving = false }
  }
  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') saveEdit()
    if (e.key === 'Escape') cancelEdit()
  }
</script>
<Tr on:click={handleClick}>
  {#if isSelectColumnVisible && columnConfig.showCheckbox}
    <Td
      style="text-align: center; padding: 0.5rem;"
      on:click={(e) => {
        e.stopPropagation()
      }}
    >
      <input
        type="checkbox"
        checked={isSelected}
        on:change={handleCheckboxChange}
        on:click={(e) => {
          e.stopPropagation()
        }}
      />
    </Td>
  {/if}
  {#if columnConfig.showStatus}
    <Td style="padding: 0.5rem;">
      <StatusBadge status={task.status} />
    </Td>
  {/if}
  {#if columnConfig.showNumber}
    <Td style="padding: 0.5rem;">
      <span style="font-family: monospace; color: #71717a;">{task.number}</span>
    </Td>
  {/if}
  {#if columnConfig.showTitle}
    <Td style="padding: 0.5rem;">
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        {#if task.photoCount > 0}
          <MediaThumbnail
            src={task.featuredPhotoUrl}
            alt={task.title}
            photoCount={task.photoCount}
            on:click={(e) => {
              e.stopPropagation()
              alert(`View ${task.photoCount} photo${task.photoCount > 1 ? 's' : ''}`)
            }}
          />
        {/if}
        {#if isEditing}
          <div on:click|stopPropagation style="display:flex; flex-direction:column; gap:0.25rem;">
            <div style="display:flex; gap:0.4rem; align-items:center;">
              <input bind:this={inputEl} bind:value={editValue} on:keydown={handleKeydown} disabled={isSaving}
                style="padding:0.25rem 0.4rem; border:1.5px solid {editError ? '#ef4444' : '#3b82f6'}; border-radius:4px; font-size:0.875rem; outline:none; min-width:180px;" />
              <button on:click={saveEdit} disabled={isSaving} title="Save (Enter)"
                style="padding:0.2rem 0.5rem; background:#3b82f6; color:white; border:none; border-radius:4px; cursor:pointer; font-size:0.75rem;">{isSaving ? '…' : '✓'}</button>
              <button on:click={cancelEdit} title="Cancel (Esc)"
                style="padding:0.2rem 0.5rem; background:#f4f4f5; color:#71717a; border:none; border-radius:4px; cursor:pointer; font-size:0.75rem;">✕</button>
            </div>
            {#if editError}<span style="font-size:0.75rem; color:#ef4444;">{editError}</span>{/if}
          </div>
        {:else}
          <span>{task.title}</span>
          <button on:click={startEditing} title="Edit title" class="edit-btn"
            style="background:#f1f5f9; border:1px solid #e2e8f0; cursor:pointer; color:#475569; font-size:1rem; padding:0.25rem 0.4rem; border-radius:5px; opacity:0; line-height:1;">✎</button>
        {/if}
      </div>
    </Td>
  {/if}
  {#if columnConfig.showProjectName}
    <Td style="padding: 0.5rem;">
      {task.projectName}
    </Td>
  {/if}
  {#if columnConfig.showDueDate}
    <Td style="padding: 0.5rem;">
      {task.dueDate ? formatDisplayDate(task.dueDate) : '—'}
    </Td>
  {/if}
  {#if columnConfig.showCoordinator}
    <Td style="padding: 0.5rem;">
      {#if task.coordinatorInitials}
        <UserAvatar
          initials={task.coordinatorInitials}
          fullName={task.coordinatorName || undefined}
        />
      {:else}
        <span style="color: #a1a1aa;">—</span>
      {/if}
    </Td>
  {/if}
  {#if columnConfig.showAssignedTo}
    <Td style="padding: 0.5rem;">
      {#if task.assignedToInitials}
        <UserAvatar
          initials={task.assignedToInitials}
          fullName={task.assignedToName || undefined}
        />
      {:else}
        <span style="color: #a1a1aa;">—</span>
      {/if}
    </Td>
  {/if}
  {#if columnConfig.showUpdates}
    <Td style="padding: 0.5rem;">
      {#if task.updatesCount > 0}
        <span style="font-size: 0.875rem; color: #71717a;">
          {task.updatesCount} update{task.updatesCount > 1 ? 's' : ''}
        </span>
      {:else}
        <span style="color: #a1a1aa;">—</span>
      {/if}
    </Td>
  {/if}
  {#if columnConfig.showTags}
    <Td style="padding: 0.5rem;">
      {#if task.tags && task.tags.length > 0}
        <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
          {#each task.tags.slice(0, 2) as tag}
            <Pill {tag} />
          {/each}
          {#if task.tags.length > 2}
            <Pill label={`+${task.tags.length - 2}`} variant="default" />
          {/if}
        </div>
      {:else}
        <span style="color: #a1a1aa;">—</span>
      {/if}
    </Td>
  {/if}
  {#if columnConfig.showWorkOrder}
    <Td style="padding: 0.5rem;">
      {#if task.workOrderId}
        <a
          href={`/work-orders/${task.workOrderId}`}
          style="color: #3b82f6; text-decoration: underline; cursor: pointer;"
          on:click={(e) => {
            e.stopPropagation()
            alert(`View work order: ${task.workOrderId}`)
          }}
        >
          #{task.workOrderNumber}
        </a>
      {:else}
        <span style="color: #a1a1aa;">—</span>
      {/if}
    </Td>
  {/if}
  {#if columnConfig.showArea}
    <Td style="padding: 0.5rem;">
      {task.areaName || '—'}
    </Td>
  {/if}
</Tr>
<style>
  :global(tr:hover) .edit-btn { opacity: 1 !important; }
</style>