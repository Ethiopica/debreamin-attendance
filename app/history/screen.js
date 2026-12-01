"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AttendanceLegend, AttendanceMark } from "../../components/AttendanceMark";
import Shell from "../../components/Shell";
import { useSession } from "../../components/AuthGate";
import { useStore } from "../../components/useStore";
import { buildGroupSummary, DAY_LABEL } from "../../lib/model";

const STATUS_NAME = {
  present: "ተገኝተዋል",
  absent: "ቀርተዋል",
  permission: "ፈቃድ ጠይቀዋል",
};

export default function HistoryScreen() {
  const { user } = useSession();
  const { state, ready, storage, reload } = useStore();

  useEffect(() => {
    reload();
  }, [reload]);

  if (!ready) {
    return (
      <Shell storage={storage}>
        <p className="loading">እየተጫነ ነው…</p>
      </Shell>
    );
  }

  if (storage !== "cloud") {
    return (
      <Shell storage={storage}>
        <section className="notice">
          <h1>የሱፓቤዝ መዝገብ አልተነበበም</h1>
          <p>ማጠቃለያው የተቀመጠውን መገኘት ከሱፓቤዝ ያነባል። ግንኙነቱን ያረጋግጡና እንደገና ይሞክሩ።</p>
        </section>
      </Shell>
    );
  }

  const allowed = new Set(user?.groups || []);
  const summaries = state.groups
    .filter((group) => allowed.has(group.id))
    .map((group) => buildGroupSummary(state, group.id))
    .filter((summary) => summary.students.length > 0 || summary.dates.length > 0);

  return (
    <Shell storage={storage}>
      <p className="back-row">
        <Link href="/">← ወደ መነሻ</Link>
      </p>
      <section className="hero">
        <p className="eyebrow">መዝገብ</p>
        <h1>የተወሰደ አቴንዳንስ</h1>
        <p>
          ለእያንዳንዱ ቡድን አንድ ሠንጠረዥ አለ። ስሞቹ በግራ በኩል ናቸው፣ በሱፓቤዝ የተቀመጠው እያንዳንዱ ቀን ደግሞ ከላይኛው ረድፍ
          ላይ ነው።
        </p>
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
  return (
    <section className="history-group" id={summary.groupId}>
      <div className="card-top">
        <h2>{summary.groupName}</h2>
        <span className="pill">{DAY_LABEL[summary.day]}</span>
      </div>
      {summary.dates.length === 0 ? (
        <p className="counts-inline">እስካሁን የተመዘገበ ቀን የለም። አቴንዳንስ ሲወሰድ እያንዳንዱ ቀን ከላይኛው ረድፍ ይጨመራል።</p>
      ) : null}
      <AttendanceLegend />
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
                {summary.dates.map((date) => (
                  <th key={date.iso} className="date-head">
                    <span>
                      {date.month} {date.day}
                    </span>
                    <small>{date.year}</small>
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
                  {student.marks.map((status, index) => {
                    const date = summary.dates[index];
                    return (
                      <td key={date.iso} className="mark-cell">
                        <AttendanceMark status={status} />
                        <span className="sr-only">
                          {student.name}፣ {date.month} {date.day} {date.year}፣ {STATUS_NAME[status] || "አልተመዘገበም"}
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
