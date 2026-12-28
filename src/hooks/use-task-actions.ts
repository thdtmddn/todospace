"use client"

import { useMemo } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { toast } from "sonner"

import type { TaskDetailSavePayload } from "@/hooks/use-task-detail-form"
import {
  createTaskWithSubtasks,
  deleteSubtask,
  deleteTask,
  restoreSubtasks,
  restoreTask,
  saveStatusChanges,
  updateTaskScheduledDate,
  updateTaskWithSubtasks,
} from "@/lib/calendar-tasks"
import {
  reconcileTaskTree,
  removeSubtask,
  type StatusRowChange,
  type TaskTree,
} from "@/lib/subtasks"
import { parseDateKey } from "@/lib/date-key"
import { createClient } from "@/lib/supabase/client"
import type { SubtaskItem } from "@/types/calendar"

const UNDO_DURATION = 8000

/** 하위 작업 트리에서 id로 찾는다. */
export function findSubtask(
  items: SubtaskItem[],
  targetId: string
): SubtaskItem | undefined {
  for (const item of items) {
    if (item.id === targetId) return item
    const found = findSubtask(item.children, targetId)
    if (found) return found
  }
}

function findStatus(tree: TaskTree, change: StatusRowChange) {
  if (change.kind === "task") return tree.status
  return findSubtask(tree.subtasks, change.id)?.status ?? tree.status
}

/** 하위 작업 하나를 지운 뒤의 트리. 상위 상태까지 D12에 맞춘다. */
export function withoutSubtask(tree: TaskTree, subtaskId: string) {
  return reconcileTaskTree(tree, {
    ...tree,
    subtasks: removeSubtask(tree.subtasks, subtaskId),
  })
}

/**
 * 작업을 저장하고 지우는 공통 동작. 알림의 '되돌리기'와 '다시 시도'는
 * 다른 화면으로 옮긴 뒤에도 동작한다. 모두 성공 여부를 돌려준다.
 */
export function useTaskActions() {
  const router = useRouter()

  return useMemo(() => {
    /** 실패하면 입력한 내용을 쥔 채 '다시 시도'를 띄운다. */
    const attempt = async (
      run: () => Promise<void>,
      options: { id: string; success: string; error: string; title: string }
    ): Promise<boolean> => {
      try {
        await run()
        toast.success(options.success, {
          id: options.id,
          description: options.title,
          duration: 4000,
          action: null,
        })
        router.refresh()
        return true
      } catch {
        toast.error(options.error, {
          id: options.id,
          description: options.title,
          duration: Infinity,
          action: {
            label: "다시 시도",
            onClick: (event) => {
              event.preventDefault()
              void attempt(run, options)
            },
          },
        })
        return false
      }
    }

    const undoable = (
      message: string,
      title: string,
      restore: () => Promise<void>,
      {
        show = toast,
        description = title,
        id,
      }: {
        show?: typeof toast.success
        description?: string
        id?: string
      } = {}
    ) => {
      show(message, {
        // id가 없으면 sonner가 새로 붙인다.
        ...(id && { id }),
        description,
        duration: UNDO_DURATION,
        action: {
          label: "되돌리기",
          onClick: () => {
            void attempt(restore, {
              id: crypto.randomUUID(),
              success: "되돌렸습니다",
              error: "되돌리지 못했습니다",
              title,
            })
          },
        },
      })
    }

    return {
      /** 상세창에서 만든 새 작업. 내용이 없으면 만들지 않는다. */
      createFromDialog(
        payload: TaskDetailSavePayload,
        /** 저장 전에 화면에 먼저 보여준 작업의 id */
        id: string = crypto.randomUUID()
      ) {
        const hasContent =
          payload.title.trim() !== "" ||
          payload.description.trim() !== "" ||
          payload.subtasks.length > 0
        if (!hasContent) return Promise.resolve(true)

        const input = { ...payload, id }
        return attempt(() => createTaskWithSubtasks(createClient(), input), {
          id: `save-${input.id}`,
          success: "새 작업을 추가했습니다",
          error: "새 작업 저장에 실패했습니다",
          title: payload.title.trim() || "제목 없는 할 일",
        })
      },

      saveFromDialog(payload: TaskDetailSavePayload) {
        return attempt(
          () => updateTaskWithSubtasks(createClient(), payload),
          {
            id: `save-${payload.id}`,
            success: "할 일 설정을 저장했습니다",
            error: "할 일 저장에 실패했습니다",
            title: payload.title.trim() || "제목 없는 할 일",
          }
        )
      },

      /** undo를 주면 저장한 뒤 '되돌리기' 알림을 띄운다. */
      async changeStatus(
        changes: StatusRowChange[],
        undo?: { tree: TaskTree; title: string }
      ) {
        try {
          await saveStatusChanges(createClient(), changes)
          router.refresh()
          if (undo) {
            undoable("작업을 완료했습니다", undo.title, () =>
              saveStatusChanges(
                createClient(),
                changes.map((change) => ({
                  ...change,
                  status: findStatus(undo.tree, change),
                }))
              )
            )
          }
          return true
        } catch {
          toast.error("상태 변경에 실패했습니다")
          router.refresh()
          return false
        }
      },

      /** task.scheduledDate는 옮기기 전 예정일. */
      async moveTask(
        task: { id: string; title: string; scheduledDate: string | null },
        date: Date | null
      ) {
        try {
          await updateTaskScheduledDate(createClient(), task.id, date)
          const message = "일정을 이동했습니다"
          const description = `${task.title} · ${
            date ? format(date, "M월 d일 (EEE)", { locale: ko }) : "날짜 없음"
          }`
          // 모바일 알림에는 '되돌리기'를 붙이지 않는다.
          if (document.documentElement.dataset.ui === "mobile") {
            toast.success(message, { description })
          } else {
            const previous = task.scheduledDate
            undoable(
              message,
              task.title,
              () =>
                updateTaskScheduledDate(
                  createClient(),
                  task.id,
                  previous ? parseDateKey(previous) : null
                ),
              // 같은 작업을 다시 옮기면 이전 '되돌리기'를 덮어쓴다.
              { show: toast.success, description, id: `move-${task.id}` }
            )
          }
          router.refresh()
          return true
        } catch {
          toast.error("일정 이동 저장에 실패했습니다")
          return false
        }
      },

      async removeTask(task: { id: string; title: string }) {
        try {
          const record = await deleteTask(createClient(), task.id)
          router.refresh()
          undoable("작업을 삭제했습니다", record.title, () =>
            restoreTask(createClient(), record)
          )
          return true
        } catch {
          toast.error("작업 삭제에 실패했습니다")
          return false
        }
      },

      async removeSubtask(
        task: TaskTree,
        subtask: { id: string; title: string }
      ) {
        const { changes } = withoutSubtask(task, subtask.id)
        try {
          const client = createClient()
          const rows = await deleteSubtask(client, task.id, subtask.id)
          await saveStatusChanges(client, changes)
          router.refresh()
          undoable("하위 작업을 삭제했습니다", subtask.title, async () => {
            const restoreClient = createClient()
            await restoreSubtasks(restoreClient, rows)
            // 지우면서 완료된 상위가 있으면 원래 상태로 돌린다.
            await saveStatusChanges(
              restoreClient,
              changes.map((change) => ({
                ...change,
                status: findStatus(task, change),
              }))
            )
          })
          return true
        } catch {
          toast.error("하위 작업 삭제에 실패했습니다")
          router.refresh()
          return false
        }
      },
    }
  }, [router])
}
