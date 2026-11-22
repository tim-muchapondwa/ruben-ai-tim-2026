import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import {
  createTask,
  deleteTask as removeTask,
  setTaskCompleted,
  subscribeToExams,
  subscribeToTasks,
} from '@/services/tasks'

function messageOf(error) {
  return error instanceof Error ? error.message : 'An unexpected task data error occurred.'
}

function createInitialState(userId) {
  return {
    userId,
    tasks: [],
    exams: [],
    tasksLoading: Boolean(userId),
    examsLoading: Boolean(userId),
    tasksError: '',
    examsError: '',
    actionError: '',
  }
}

export function useTasks() {
  const { user } = useAuth()
  const userId = user?.uid
  const [data, setData] = useState(() => createInitialState(userId))
  const [refreshKey, setRefreshKey] = useState(0)

  if (data.userId !== userId) setData(createInitialState(userId))

  useEffect(() => {
    if (!userId) return undefined

    const updateIfCurrentUser = (update) => {
      setData((current) => current.userId === userId ? { ...current, ...update } : current)
    }

    const unsubscribeTasks = subscribeToTasks(
      userId,
      (tasks) => updateIfCurrentUser({ tasks, tasksLoading: false, tasksError: '' }),
      (error) => updateIfCurrentUser({ tasksLoading: false, tasksError: messageOf(error) }),
    )
    const unsubscribeExams = subscribeToExams(
      userId,
      (exams) => updateIfCurrentUser({ exams, examsLoading: false, examsError: '' }),
      (error) => updateIfCurrentUser({ examsLoading: false, examsError: messageOf(error) }),
    )

    return () => {
      unsubscribeTasks()
      unsubscribeExams()
    }
  }, [userId, refreshKey])

  const addTask = useCallback(async (task) => {
    if (!userId) {
      setData((current) => ({ ...current, actionError: 'Sign in before saving a task.' }))
      return false
    }

    try {
      await createTask(userId, task)
      setData((current) => current.userId === userId ? { ...current, actionError: '' } : current)
      return true
    } catch (error) {
      setData((current) => current.userId === userId
        ? { ...current, actionError: messageOf(error) }
        : current)
      return false
    }
  }, [userId])

  const toggleTask = useCallback(async (task) => {
    if (!userId) {
      setData((current) => ({ ...current, actionError: 'Sign in before updating a task.' }))
      return false
    }

    try {
      await setTaskCompleted(task.id, !task.completed)
      setData((current) => current.userId === userId ? { ...current, actionError: '' } : current)
      return true
    } catch (error) {
      setData((current) => current.userId === userId
        ? { ...current, actionError: messageOf(error) }
        : current)
      return false
    }
  }, [userId])

  const deleteTask = useCallback(async (taskId) => {
    if (!userId) {
      setData((current) => ({ ...current, actionError: 'Sign in before deleting a task.' }))
      return false
    }

    try {
      await removeTask(taskId)
      setData((current) => current.userId === userId ? { ...current, actionError: '' } : current)
      return true
    } catch (error) {
      setData((current) => current.userId === userId
        ? { ...current, actionError: messageOf(error) }
        : current)
      return false
    }
  }, [userId])

  const retry = useCallback(() => setRefreshKey((current) => current + 1), [])

  return {
    tasks: data.tasks,
    exams: data.exams,
    tasksLoading: data.tasksLoading,
    examsLoading: data.examsLoading,
    tasksError: data.tasksError || data.actionError,
    examsError: data.examsError,
    addTask,
    toggleTask,
    deleteTask,
    retry,
  }
}
