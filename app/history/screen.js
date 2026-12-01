"use client";

import Link from "next/link";
import Shell from "../../components/Shell";
import { useSession } from "../../components/AuthGate";
import { useStore } from "../../components/useStore";
import { buildGroupSummary, DAY_LABEL, studiedDates } from "../../lib/model";

const STATUS_NAME = {
  present: "ተገኝተዋል",
  absent: "ቀርተዋል",
  permission: "ፈቃድ ጠይቀዋል",
};

export default function HistoryScreen() {
  const { user } = useSession();
  const { state, ready, storage } = useStore();

  if (!ready) {
    return (
      <Shell storage={storage}>
        <p className="loading">እየተጫነ ነው…</p>
      </Shell>
    );
  }

  const allowed = new Set(user?.groups || []);
  const summaries = state.groups
    .filter((group) => allowed.has(group.id) && studiedDates(state, group.id).length > 0)
    .map((group) => buildGroupSummary(state, group.id));

  return (
    <Shell storage={storage}>
      <p className="back-row">
        <Link href="/">← ወደ መነሻ</Link>
      </p>
      <section className="hero">
        <p className="eyebrow">መዝገብ</p>
        <h1>የተወሰደ አቴንዳንስ</h1>
        <p>ቀደም ሲል የተመዘገበው መገኘት ለእያንዳንዱ ቡድን በማጠቃለያ ይታያል። ይህ እይታ ለማየት ብቻ ነው።</p>
      </section>
      {summaries.length === 0 ? (
        <section className="notice">
          <h2>እስካሁን የተወሰደ አቴንዳንስ የለም</h2>
          <p>አቴንዳንስ ከተመዘገበ በኋላ የእያንዳንዱ ቡድን ማጠቃለያ እዚህ ይታያል።</p>
        </section>
      ) : (
        summaries.map((summary) => <GroupSummary key={summary.groupId} summary={summary} />)
      )}
    </Shell>
  );
}

function GroupSummary({ summary }) {
  const totals = summary.students.reduce(
    (counts, student) => ({
      present: counts.present + student.present,
      absent: counts.absent + student.absent,
      permission: counts.permission + student.permission,
    }),
    { present: 0, absent: 0, permission: 0 },
  );

  return (
    <section className="history-group">
      <div className="card-top">
        <h2>{summary.groupName}</h2>
        <span className="pill">
          {DAY_LABEL[summary.day]} · {summary.dates.length} ቀን
        </span>
      </div>
      <p className="counts-inline">
        {summary.students.length} ተማሪዎች · ተገኝተዋል {totals.present} · ቀርተዋል {totals.absent} · ፈቃድ {totals.permission}
      </p>
      <ul className="legend">
        <li>
          <span className="swatch mark-present" /> ተገኝተዋል
        </li>
        <li>
          <span className="swatch mark-absent" /> ቀርተዋል
        </li>
        <li>
          <span className="swatch mark-permission" /> ፈቃድ ጠይቀዋል
        </li>
      </ul>
      {summary.students.length === 0 ? (
        <section className="notice compact">
          <p>ለዚህ ቡድን የተማሪ ስም የለም።</p>
        </section>
      ) : (
        <div className="summary-scroll">
          <table className="summary-table">
            <thead>
              <tr>
                <th className="name-col">ስም</th>
                <th className="count-col present-ink">ተ</th>
                <th className="count-col absent-ink">ቀ</th>
                <th className="count-col permission-ink">ፈ</th>
                {summary.dates.map((date, index) => (
                  <th key={date.iso} className="date-head">
                    <span>{date.day}</span>
                    <small>{date.month}</small>
                    {index === 0 || date.year !== summary.dates[index - 1].year ? <small>{date.year}</small> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.students.map((student) => (
                <tr key={student.id}>
                  <th className="name-col" scope="row">
                    {student.name}
                  </th>
                  <td className="count-col present-ink">{student.present}</td>
                  <td className="count-col absent-ink">{student.absent}</td>
                  <td className="count-col permission-ink">{student.permission}</td>
                  {student.marks.map((status, index) => {
                    const date = summary.dates[index];
                    return (
                      <td key={date.iso} className={status ? `mark-cell mark-${status}` : "mark-cell"}>
                        <span className="sr-only">
                          {student.name}፣ {date.day} {date.month} {date.year}፣ {STATUS_NAME[status] || "አልተመዘገበም"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
