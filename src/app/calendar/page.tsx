import { TodoCalendar } from "@/components/calendar/todo-calendar"

export default function CalendarPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <TodoCalendar />
    </div>
  )
}
