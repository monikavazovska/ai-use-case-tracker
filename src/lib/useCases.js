import { supabase } from './supabaseClient'

// All Supabase calls for use cases live here.
// Column names are exactly as in CLAUDE.md.

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

// departments(name) pulls the department name through the
// use_cases.department_id -> departments.id foreign key.
const USE_CASE_COLUMNS =
  'id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, departments(name)'

// Only these fields are ever sent from the form.
// status and manager_comment are NEVER sent: the database protects them.
function editableFields(values) {
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.ai_tool,
    department_id: values.department_id,
    hours_saved_per_week: Number(values.hours_saved_per_week),
  }
}

// The logged-in user's own use cases, newest first.
// RLS already limits employees to their own rows; the user_id filter also
// keeps this list personal for managers (who may read all use cases).
export async function fetchMyUseCases(userId) {
  const { data, error } = await supabase
    .from('use_cases')
    .select(USE_CASE_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchDepartments() {
  const { data, error } = await supabase.from('departments').select('id, name').order('name')
  if (error) throw error
  return data
}

export async function createUseCase(userId, values) {
  const { error } = await supabase.from('use_cases').insert({ user_id: userId, ...editableFields(values) })
  if (error) throw error
}

export async function updateUseCase(id, values) {
  const { data, error } = await supabase
    .from('use_cases')
    .update(editableFields(values))
    .eq('id', id)
    .select('id')
  if (error) throw error
  // RLS hides rows you may not change, so "0 rows" means not allowed / not found.
  if (data.length === 0) throw new Error('This use case was not found or you are not allowed to change it.')
}

export async function deleteUseCase(id) {
  const { data, error } = await supabase.from('use_cases').delete().eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('This use case was not found or you are not allowed to delete it.')
}
