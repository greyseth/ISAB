import { useContext, useState } from "react";
import "../assets/css/components/popups/schedule-popup.css";
import { PopupContext } from "../providers/PopupProvider";
import { useEffect } from "react";

// Usage:
//
// setPopup({
//   hideHeader: true, // the popup shows its own title and buttons
//   width: "min(1000px, 90vw)",
//   elements: (
//     <SchedulePopup
//       params={{
//         title: "Your Schedule",
//         subtitle: "Draw what times you're available and what times you're not.",
//         startData: [{ day: "monday", time: "10:00 - 12:00", status: 3 }],
//         editable: true,
//         onSubmit: (schedule) => console.log(schedule), // [{ day, time, status }]
//       }}
//     />
//   ),
// });
//
// status: 1 = definitely unavailable (red), 2 = sometimes unavailable (yellow),
//         3 = rarely unavailable (green)

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const STATUSES = [
  { value: 3, label: "Rarely unavailable" },
  { value: 2, label: "Sometimes unavailable" },
  { value: 1, label: "Definitely unavailable" },
];

const emptyDraft = { start: "", end: "", status: 3 };

// "13:30" -> "1:30pm", "10:00" -> "10am"
function formatHour(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${hour}${suffix}`
    : `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}

// "10:00 - 12:00" -> "10am - 12pm"
function formatTime(time) {
  return time
    .split("-")
    .map((t) => formatHour(t.trim()))
    .join(" - ");
}

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.trim().split(":").map(Number);
  return h * 60 + m;
};

export default function SchedulePopup({ params }) {
  const { setPopup } = useContext(PopupContext);
  const { title, subtitle, startData, editable, onSubmit } = params ?? {};

  const [schedule, setSchedule] = useState(startData ?? []);
  const [addingDay, setAddingDay] = useState(null); // day that has the add form open
  const [draft, setDraft] = useState(emptyDraft);
  const [error, setError] = useState("");

  const openAdd = (day) => {
    setAddingDay(day);
    setDraft(emptyDraft);
    setError("");
  };

  const addTime = () => {
    if (!draft.start || !draft.end)
      return setError("Choose a start and end time.");

    const start = toMinutes(draft.start);
    const end = toMinutes(draft.end);
    if (end <= start)
      return setError("The end time must be after the start time.");

    const overlaps = schedule.some((s) => {
      if (s.day !== addingDay) return false;
      const [sStart, sEnd] = s.time.split("-").map(toMinutes);
      return start < sEnd && end > sStart;
    });
    if (overlaps)
      return setError("This overlaps with a time you already added.");

    setSchedule((s) => [
      ...s,
      {
        day: addingDay,
        time: `${draft.start} - ${draft.end}`,
        status: draft.status,
      },
    ]);
    setAddingDay(null);
  };

  const removeTime = (item) => setSchedule((s) => s.filter((x) => x !== item));

  const submit = () => {
    if (onSubmit) onSubmit(schedule);
    setPopup({});
  };

  return (
    <div className="schedule-popup">
      <h1>{title ?? "Schedule"}</h1>
      {subtitle ? <p className="schedule-subtitle">{subtitle}</p> : null}

      <div className="schedule-body">
        <div className="schedule-painter">
          <h3>Schedule Painter</h3>

          <div className="schedule-table">
            {DAYS.map((day) => {
              const items = schedule
                .filter((s) => s.day?.toLowerCase() === day)
                .sort(
                  (a, b) =>
                    toMinutes(a.time.split("-")[0]) -
                    toMinutes(b.time.split("-")[0]),
                );

              return (
                <div className="schedule-row" key={day}>
                  <p className="schedule-day">{day}</p>

                  <div className="schedule-times">
                    {items.map((item) =>
                      editable ? (
                        <button
                          type="button"
                          key={item.time}
                          className={`schedule-chip status-${item.status}`}
                          title="Click to remove"
                          onClick={() => removeTime(item)}
                        >
                          {formatTime(item.time)}
                        </button>
                      ) : (
                        <span
                          key={item.time}
                          className={`schedule-chip status-${item.status}`}
                        >
                          {formatTime(item.time)}
                        </span>
                      ),
                    )}

                    {editable && addingDay !== day ? (
                      <button
                        type="button"
                        className="schedule-add"
                        aria-label={`Add a time on ${day}`}
                        onClick={() => openAdd(day)}
                      >
                        +
                      </button>
                    ) : null}

                    {editable && addingDay === day ? (
                      <div className="schedule-form">
                        <input
                          type="time"
                          className="nostyle"
                          aria-label="Start time"
                          value={draft.start}
                          onChange={(e) =>
                            setDraft({ ...draft, start: e.target.value })
                          }
                        />
                        <span>-</span>
                        <input
                          type="time"
                          className="nostyle"
                          aria-label="End time"
                          value={draft.end}
                          onChange={(e) =>
                            setDraft({ ...draft, end: e.target.value })
                          }
                        />

                        {STATUSES.map((s) => (
                          <button
                            type="button"
                            key={s.value}
                            title={s.label}
                            aria-label={s.label}
                            className={`schedule-dot status-${s.value} ${
                              draft.status === s.value ? "selected" : ""
                            }`}
                            onClick={() =>
                              setDraft({ ...draft, status: s.value })
                            }
                          />
                        ))}

                        <button
                          type="button"
                          className="schedule-small"
                          onClick={addTime}
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          className="schedule-small schedule-cancel"
                          onClick={() => setAddingDay(null)}
                        >
                          Cancel
                        </button>

                        {error ? (
                          <p className="schedule-error">{error}</p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="schedule-legend">
          <h3>Availability Information</h3>
          {STATUSES.map((s) => (
            <p key={s.value}>
              <span className={`schedule-square status-${s.value}`}></span>
              {s.label}
            </p>
          ))}
        </div>
      </div>

      <div className="schedule-controls">
        <button type="button" onClick={() => setPopup({})}>
          {editable ? "Cancel" : "Close"}
        </button>
        {editable ? (
          <button type="button" onClick={submit}>
            Save
          </button>
        ) : null}
      </div>
    </div>
  );
}
