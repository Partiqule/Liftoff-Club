import { googleCalendarUrl, outlookCalendarUrl } from '@/lib/calendar'
import type { Launch } from '@/lib/types'

export function CalendarLinks({ launch, baseUrl }: { launch: Launch; baseUrl: string }) {
  const google = googleCalendarUrl(launch, baseUrl)
  const outlook = outlookCalendarUrl(launch, baseUrl)
  return (
    <section>
      <h2>Add to your calendar</h2>
      <p className="lede">To keep up with changes, subscribe to the calendar on the Launches page.</p>
      <div className="tickets">
        <a className="ticket" href={`/launches/${launch.id}/event.ics`}>
          Apple / .ics
        </a>
        <a className="ticket" href={google}>
          Google
        </a>
        <a className="ticket" href={outlook}>
          Outlook
        </a>
      </div>
    </section>
  )
}
