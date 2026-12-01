"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Shell from "../../components/Shell";
import { useSession } from "../../components/AuthGate";
import { formatAmharicDate, isISODate } from "../../lib/model";

export default function FacilitatorListScreen() {
  const { user } = useSession();
  const [reports, setReports] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const response = await fetch("/api/facilitator", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "ቅጾቹ አልተነበቡም።");
        if (!ignore) setReports(data.reports || []);
      } catch (caught) {
        if (!ignore) setError(caught.message);
      } finally {
        if (!ignore) setReady(true);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <Shell>
      <p className="back-row">
        <Link href="/">← ወደ ቡድኖች</Link>
      </p>
      <section className="hero">
        <p className="eyebrow">የሰንበት ትምህርት</p>
        <h1>የክፍል ፋሲሊቴተር ሳምንታዊ ሪፖርት</h1>
        <p>
          የእያንዳንዱን ክፍል የትምህርት ሂደት፣ የተማሪዎችን መገኘትና ተሳትፎ፣ የተከሰቱ ችግሮችንና የተወሰዱ መፍትሔዎችን ለመከታተል።
          ቅጹን የሚሞሉት አስተዳዳሪው ፈቃድ የሰጣቸው ፋሲሊቴተሮች ብቻ ናቸው።
        </p>
      </section>
      <div className="actions">
        <Link href="/facilitator/new" className="link-button primary">
          አዲስ ቅጽ
        </Link>
      </div>
      {!ready ? <p className="loading">እየተጫነ ነው…</p> : null}
      {error ? <p className="feedback error">{error}</p> : null}
      {ready && !error && reports.length === 0 ? (
        <section className="notice">
          <h2>ገና የተቀመጠ ቅጽ የለም</h2>
          <p>
            {user?.role === "admin"
              ? "ፋሲሊቴተሮች ቅጽ ሲያስቀምጡ እዚህ ይታያል። ፈቃድ ከተጠቃሚዎች ገጽ ይሰጣል።"
              : "ከትምህርቱ በኋላ የዚህን ሳምንት ቅጽ ይሙሉ።"}
          </p>
        </section>
      ) : null}
      <div className="cards">
        {reports.map((report) => (
          <Link key={report.id} href={`/facilitator/${report.id}`} className="card facilitator-card">
            <div className="card-top">
              <h2>{report.className}</h2>
            </div>
            <p>{isISODate(report.reportDate) ? formatAmharicDate(report.reportDate) : report.reportDate}</p>
            <p className="counts-inline">
              {report.facilitatorName}
              {user?.role === "admin" && report.ownerEmail ? ` · ${report.ownerEmail}` : ""}
            </p>
            <span className="open">ቅጹን ክፈት</span>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
