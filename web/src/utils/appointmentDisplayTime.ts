/**
 * One way of turning an appointment into the date and time a patient sees.
 *
 * An appointment carries its time twice. `startsAt` and `endsAt` come from
 * the consultation session and are real instants - a `timestamptz`, with a
 * zone. `scheduledDate`, `startTime` and `endTime` come from the booking
 * row, which has no timezone column at all: they are bare wall-clock
 * strings whose meaning depends on who wrote them.
 *
 * The two drift apart by the viewer's UTC offset, and the screens had
 * opposite ideas about which to trust. The appointment card read the
 * instant first and fell back to the strings; the details screen read the
 * strings first and fell back to the instant. So the same appointment read
 * 10:00 PM in one place and 11:00 PM in the other - exactly the one hour
 * between UTC and West Africa, and exactly the hour between GMT and BST
 * that will do the same thing to UK bookings every summer.
 *
 * The instant wins here, always, because it is the only one of the two that
 * knows what it means. The strings are a fallback for a booking that has no
 * consultation behind it yet, and nothing else.
 *
 * Date and time are returned together, from the same source, so they cannot
 * come from different ones. That mattered more than it looks: a 00:30
 * booking in Lagos is the previous day in UTC, and a screen taking the date
 * from the instant and the time from the string would have shown a date and
 * a time belonging to different days.
 */

export type AppointmentTimeSource = {
  startsAt?: string | null;
  endsAt?: string | null;
  scheduledDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
};

export type AppointmentDisplayTime = {
  date: string;
  time: string;
  endTime: string;
  /** Which record the figures came from, for anything that needs to say so. */
  basis: "consultation" | "booking";
};

const PLACEHOLDER = "-";

function instant(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A bare `YYYY-MM-DD`, read as that calendar day rather than as UTC. */
function dateOnly(value?: string | null) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return instant(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** A bare `HH:MM`, placed on the given day. */
function wallClock(day: Date | null, value?: string | null) {
  if (!day || !value) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const placed = new Date(day);
  placed.setHours(Number(match[1]) || 0, Number(match[2]) || 0, 0, 0);
  return Number.isNaN(placed.getTime()) ? null : placed;
}

export function formatAppointmentDay(date: Date) {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatAppointmentClock(date: Date) {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function getAppointmentDisplayTime(
  source: AppointmentTimeSource,
): AppointmentDisplayTime {
  const start = instant(source.startsAt);
  if (start) {
    const end = instant(source.endsAt);
    return {
      date: formatAppointmentDay(start),
      time: formatAppointmentClock(start),
      endTime: end ? formatAppointmentClock(end) : PLACEHOLDER,
      basis: "consultation",
    };
  }

  const day = dateOnly(source.scheduledDate);
  const bookedStart = wallClock(day, source.startTime);
  const bookedEnd = wallClock(day, source.endTime);
  return {
    date: day ? formatAppointmentDay(day) : PLACEHOLDER,
    time: bookedStart ? formatAppointmentClock(bookedStart) : PLACEHOLDER,
    endTime: bookedEnd ? formatAppointmentClock(bookedEnd) : PLACEHOLDER,
    basis: "booking",
  };
}

/**
 * When the appointment actually ends, as an instant.
 *
 * Returns null where only the booking strings exist, because a wall-clock
 * time with no zone cannot be placed on the timeline without guessing - and
 * anything deciding whether a consultation is overdue must not guess. A
 * caller that gets null should say it does not know rather than pick an
 * answer.
 */
export function getAppointmentEndInstant(
  source: AppointmentTimeSource,
): Date | null {
  return instant(source.endsAt);
}
