export function AttendanceMark({ status }) {
  if (status === "present") {
    return (
      <svg className="att-mark att-check" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.4 8.4 L6.2 12.1 L13.6 3.6" />
      </svg>
    );
  }
  if (status === "absent") {
    return (
      <svg className="att-mark att-cross" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.4 3.4 L12.6 12.6 M12.6 3.4 L3.4 12.6" />
      </svg>
    );
  }
  if (status === "permission") {
    return (
      <svg className="att-mark att-circle" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="5.2" />
      </svg>
    );
  }
  return null;
}

export function AttendanceLegend() {
  return (
    <ul className="legend">
      <li>
        <AttendanceMark status="present" /> ተገኝተዋል
      </li>
      <li>
        <AttendanceMark status="absent" /> ቀርተዋል
      </li>
      <li>
        <AttendanceMark status="permission" /> ፈቃድ ጠይቀዋል
      </li>
    </ul>
  );
}
