import { AI_TOOLS, STATUSES } from './useCases'

// Pure functions: turn the list of use cases into the dashboard numbers.
// No Supabase calls here, so the maths is easy to read and check.

const IN_USE = 'In use'

const byValueDesc = (a, b) => b.value - a.value || a.label.localeCompare(b.label)

export function computeDashboardStats(useCases, departments) {
  const inUse = useCases.filter((uc) => uc.status === IN_USE)
  const hours = (uc) => Number(uc.hours_saved_per_week) || 0

  // 1. Total weekly hours saved - ONLY use cases with status 'In use'.
  const totalHoursInUse = inUse.reduce((sum, uc) => sum + hours(uc), 0)

  // 2. Number of use cases per status (all four, also those with 0).
  const countByStatus = STATUSES.map((status) => ({
    label: status,
    value: useCases.filter((uc) => uc.status === status).length,
  }))

  // 3. Hours saved per department - also ONLY 'In use', so it adds up to (1).
  const hoursByDepartment = departments
    .map((d) => ({
      label: d.name,
      value: inUse.filter((uc) => uc.department_id === d.id).reduce((sum, uc) => sum + hours(uc), 0),
    }))
    .sort(byValueDesc)
  const noDepartmentHours = inUse.filter((uc) => !uc.department_id).reduce((sum, uc) => sum + hours(uc), 0)
  if (noDepartmentHours > 0) hoursByDepartment.push({ label: 'No department', value: noDepartmentHours })

  // 4. Most used AI tools - number of use cases per tool, all statuses.
  const useCasesByTool = AI_TOOLS.map((tool) => ({
    label: tool,
    value: useCases.filter((uc) => uc.ai_tool === tool).length,
  })).sort(byValueDesc)
  const noTool = useCases.filter((uc) => !uc.ai_tool).length
  if (noTool > 0) useCasesByTool.push({ label: 'Not set', value: noTool })

  return {
    totalUseCases: useCases.length,
    inUseCount: inUse.length,
    totalHoursInUse,
    countByStatus,
    hoursByDepartment,
    useCasesByTool,
  }
}

// 12.5 -> "12.5", 12 -> "12"
export function formatHours(value) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 1 })
}
